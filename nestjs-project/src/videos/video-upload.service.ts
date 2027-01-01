import { InjectQueue } from '@nestjs/bullmq';
import { Inject, Injectable, Logger } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import type { Queue } from 'bullmq';
import { randomUUID } from 'crypto';
import { extname } from 'path';
import { Repository } from 'typeorm';
import { ChannelsService } from '../channels/channels.service';
import {
  InvalidPartNumberException,
  InvalidUploadStateException,
  UnsupportedVideoFormatException,
  UploadIncompleteException,
  VideoNotFoundException,
  VideoTooLargeException,
} from '../common/exceptions/domain.exception';
import storageConfig from '../config/storage.config';
import { StorageService } from '../storage/storage.service';
import { CompleteUploadDto } from './dto/complete-upload.dto';
import { CreateVideoDto } from './dto/create-video.dto';
import {
  CompleteUploadResponseDto,
  CreateVideoResponseDto,
  PartUrlDto,
  PartUrlsResponseDto,
  StoredPartsResponseDto,
} from './dto/upload-response.dto';
import { Video, VideoStatus } from './entities/video.entity';
import { findOwnedVideo } from './find-owned-video';
import { insertWithPublicId } from './public-id.util';
import {
  MAX_VIDEO_SIZE_BYTES,
  VIDEO_CONTENT_TYPES,
  VIDEO_EXTENSIONS,
  VIDEO_PROCESS_ATTEMPTS,
  VIDEO_PROCESS_JOB,
  VIDEO_PROCESSING_QUEUE,
  type VideoProcessJobData,
} from './videos.constants';

type UploadingVideo = Video & { upload_id: string };

@Injectable()
export class VideoUploadService {
  private readonly logger = new Logger(VideoUploadService.name);

  constructor(
    @InjectRepository(Video)
    private readonly videos: Repository<Video>,
    private readonly channelsService: ChannelsService,
    private readonly storage: StorageService,
    @InjectQueue(VIDEO_PROCESSING_QUEUE)
    private readonly queue: Queue<VideoProcessJobData>,
    @Inject(storageConfig.KEY)
    private readonly config: ConfigType<typeof storageConfig>,
  ) {}

  async create(
    userId: string,
    dto: CreateVideoDto,
  ): Promise<CreateVideoResponseDto> {
    const extension = extname(dto.filename).toLowerCase();
    if (
      !VIDEO_EXTENSIONS.includes(extension) ||
      !VIDEO_CONTENT_TYPES.includes(dto.content_type)
    ) {
      throw new UnsupportedVideoFormatException();
    }
    if (dto.size_bytes > MAX_VIDEO_SIZE_BYTES) {
      throw new VideoTooLargeException();
    }

    const channel = await this.channelsService.findByUserId(userId);
    if (!channel) throw new VideoNotFoundException();

    const draft = await this.insertDraft(channel.id, dto);
    let uploadId: string;
    try {
      uploadId = await this.storage.createMultipartUpload(
        draft.original_key,
        dto.content_type,
      );
      await this.videos.update(draft.id, { upload_id: uploadId });
    } catch (error) {
      await this.videos.delete(draft.id);
      throw error;
    }

    const partCount = this.partCount(dto.size_bytes);
    const partNumbers = Array.from({ length: partCount }, (_, i) => i + 1);
    return {
      public_id: draft.public_id,
      status: VideoStatus.DRAFT,
      part_size: this.config.partSize,
      part_count: partCount,
      parts: await this.signParts(draft.original_key, uploadId, partNumbers),
      expires_at: this.expiresAt(),
    };
  }

  async listParts(
    userId: string,
    publicId: string,
  ): Promise<StoredPartsResponseDto> {
    const video = await this.findUploading(userId, publicId);
    const parts = await this.storage.listParts(
      video.original_key,
      video.upload_id,
    );
    return {
      parts: parts.map((part) => ({
        part_number: part.partNumber,
        etag: part.etag,
        size_bytes: part.size,
      })),
    };
  }

  async createPartUrls(
    userId: string,
    publicId: string,
    partNumbers: number[],
  ): Promise<PartUrlsResponseDto> {
    const video = await this.findUploading(userId, publicId);
    const partCount = this.partCount(video.size_bytes);
    if (partNumbers.some((partNumber) => partNumber > partCount)) {
      throw new InvalidPartNumberException();
    }
    return {
      parts: await this.signParts(
        video.original_key,
        video.upload_id,
        partNumbers,
      ),
      expires_at: this.expiresAt(),
    };
  }

  async complete(
    userId: string,
    publicId: string,
    dto: CompleteUploadDto,
  ): Promise<CompleteUploadResponseDto> {
    const video = await this.findUploading(userId, publicId);
    await this.assertAllPartsStored(video, dto);

    // Conditional update: only one of two concurrent requests moves on.
    const claimed = await this.videos.update(
      { id: video.id, status: VideoStatus.DRAFT },
      { status: VideoStatus.PROCESSING },
    );
    if (!claimed.affected) throw new InvalidUploadStateException();

    try {
      await this.storage.completeMultipartUpload(
        video.original_key,
        video.upload_id,
        dto.parts.map((part) => ({
          partNumber: part.part_number,
          etag: part.etag,
        })),
      );
    } catch (error) {
      await this.videos.update(video.id, { status: VideoStatus.DRAFT });
      throw error;
    }
    await this.videos.update(video.id, { upload_id: null });

    const storedSize = await this.storage.getObjectSize(video.original_key);
    if (storedSize !== video.size_bytes) {
      await this.markFailed(video.id, 'Stored file size differs from declared');
      throw new UploadIncompleteException();
    }

    await this.publishProcessing(video.id);
    return { public_id: video.public_id, status: VideoStatus.PROCESSING };
  }

  async abort(userId: string, publicId: string): Promise<void> {
    const video = await this.findUploading(userId, publicId);
    const removed = await this.videos.delete({
      id: video.id,
      status: VideoStatus.DRAFT,
    });
    if (!removed.affected) throw new InvalidUploadStateException();
    await this.storage.abortMultipartUpload(
      video.original_key,
      video.upload_id,
    );
    if (video.custom_thumbnail_key) {
      await this.storage.deleteObject(video.custom_thumbnail_key);
    }
  }

  private async insertDraft(
    channelId: string,
    dto: CreateVideoDto,
  ): Promise<Video> {
    const id = randomUUID();
    const extension = extname(dto.filename);
    const draft = {
      id,
      channel_id: channelId,
      title: dto.filename.slice(0, -extension.length) || dto.filename,
      original_filename: dto.filename,
      content_type: dto.content_type,
      size_bytes: dto.size_bytes,
      original_key: `videos/${id}/original`,
    };

    return insertWithPublicId(async (publicId) => {
      // ON CONFLICT DO NOTHING: a collision does not raise an error.
      const result = await this.videos
        .createQueryBuilder()
        .insert()
        .values({ ...draft, public_id: publicId })
        .orIgnore()
        .returning('id')
        .execute();
      const inserted = (result.raw as unknown[]).length > 0;
      return inserted ? this.videos.findOneByOrFail({ id }) : null;
    });
  }

  private async findUploading(
    userId: string,
    publicId: string,
  ): Promise<UploadingVideo> {
    const video = await findOwnedVideo(
      this.videos,
      this.channelsService,
      userId,
      publicId,
    );
    if (video.status !== VideoStatus.DRAFT || !video.upload_id) {
      throw new InvalidUploadStateException();
    }
    return video as UploadingVideo;
  }

  private async assertAllPartsStored(
    video: UploadingVideo,
    dto: CompleteUploadDto,
  ): Promise<void> {
    const partCount = this.partCount(video.size_bytes);
    const inOrder =
      dto.parts.length === partCount &&
      dto.parts.every((part, index) => part.part_number === index + 1);
    if (!inOrder) throw new UploadIncompleteException();

    try {
      const stored = await this.storage.listParts(
        video.original_key,
        video.upload_id,
      );
      const etags = new Map(
        stored.map((part) => [part.partNumber, unquote(part.etag)]),
      );
      const size = stored.reduce((total, part) => total + part.size, 0);
      const matches =
        stored.length === partCount &&
        size === video.size_bytes &&
        dto.parts.every(
          (part) => etags.get(part.part_number) === unquote(part.etag),
        );
      if (!matches) throw new UploadIncompleteException();
    } catch (error) {
      // A concurrent completion consumes the upload while we look at it.
      const current = await this.videos.findOneBy({ id: video.id });
      if (current?.status !== VideoStatus.DRAFT) {
        throw new InvalidUploadStateException();
      }
      throw error;
    }
  }

  private async publishProcessing(videoId: string): Promise<void> {
    try {
      await this.queue.add(
        VIDEO_PROCESS_JOB,
        { videoId },
        {
          jobId: videoId,
          attempts: VIDEO_PROCESS_ATTEMPTS,
          backoff: { type: 'exponential', delay: 5000 },
          removeOnComplete: true,
        },
      );
    } catch (error) {
      this.logger.error(`Could not queue video ${videoId}`, error);
      await this.markFailed(
        videoId,
        'Could not queue the video for processing',
      );
      throw error;
    }
  }

  private async markFailed(videoId: string, reason: string): Promise<void> {
    await this.videos.update(videoId, {
      status: VideoStatus.FAILED,
      failure_reason: reason,
    });
  }

  private signParts(
    key: string,
    uploadId: string,
    partNumbers: number[],
  ): Promise<PartUrlDto[]> {
    return Promise.all(
      partNumbers.map(async (partNumber) => ({
        part_number: partNumber,
        url: await this.storage.getPartUploadUrl(key, uploadId, partNumber),
      })),
    );
  }

  private partCount(sizeBytes: number): number {
    return Math.ceil(sizeBytes / this.config.partSize);
  }

  private expiresAt(): string {
    return new Date(
      Date.now() + this.config.urlExpirationSeconds * 1000,
    ).toISOString();
  }
}

function unquote(etag: string): string {
  return etag.replaceAll('"', '');
}
