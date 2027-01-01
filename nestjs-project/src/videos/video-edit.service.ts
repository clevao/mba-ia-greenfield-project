import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomBytes } from 'crypto';
import { IsNull, Not, Repository } from 'typeorm';
import { CategoriesService } from '../categories/categories.service';
import { ChannelsService } from '../channels/channels.service';
import {
  CategoryNotFoundException,
  VideoNotFoundException,
  VideoNotPublishableException,
} from '../common/exceptions/domain.exception';
import { StorageService } from '../storage/storage.service';
import { UpdateVideoDto } from './dto/update-video.dto';
import { VideoResponseDto } from './dto/video-response.dto';
import { Video, VideoStatus } from './entities/video.entity';
import { findOwnedVideo } from './find-owned-video';
import { imageType } from './image-type.util';
import { loadOwnerVideo } from './owner-video';

@Injectable()
export class VideoEditService {
  constructor(
    @InjectRepository(Video)
    private readonly videos: Repository<Video>,
    private readonly channelsService: ChannelsService,
    private readonly categoriesService: CategoriesService,
    private readonly storage: StorageService,
  ) {}

  async update(
    userId: string,
    publicId: string,
    dto: UpdateVideoDto,
  ): Promise<VideoResponseDto> {
    const video = await this.findOwned(userId, publicId);
    if (
      dto.category_id &&
      !(await this.categoriesService.exists(dto.category_id))
    ) {
      throw new CategoryNotFoundException();
    }

    // Only the sent columns: the worker writes to the same row meanwhile.
    const changes = Object.fromEntries(
      Object.entries(dto).filter(([, value]) => value !== undefined),
    );
    if (Object.keys(changes).length > 0) {
      // A published video keeps a category, even if it was just published.
      const removesCategory = dto.category_id === null;
      const updated = await this.videos.update(
        {
          id: video.id,
          ...(removesCategory && { published_at: IsNull() }),
        },
        changes,
      );
      if (removesCategory && !updated.affected) {
        throw new VideoNotPublishableException();
      }
    }
    return this.present(video.id);
  }

  /** Publishing twice keeps the first publication date. */
  async publish(userId: string, publicId: string): Promise<VideoResponseDto> {
    const video = await this.findOwned(userId, publicId);
    if (video.published_at) return this.present(video.id);
    if (
      video.status !== VideoStatus.READY ||
      !video.title.trim() ||
      !video.category_id
    ) {
      throw new VideoNotPublishableException();
    }

    // Conditional update: the video may have changed since it was read.
    const published = await this.videos.update(
      {
        id: video.id,
        status: VideoStatus.READY,
        category_id: Not(IsNull()),
        published_at: IsNull(),
      },
      { published_at: new Date() },
    );
    if (!published.affected) {
      const current = await this.videos.findOneBy({ id: video.id });
      if (!current?.published_at) throw new VideoNotPublishableException();
    }
    return this.present(video.id);
  }

  async unpublish(userId: string, publicId: string): Promise<VideoResponseDto> {
    const video = await this.findOwned(userId, publicId);
    await this.videos.update(video.id, { published_at: null });
    return this.present(video.id);
  }

  /** A new key per upload, so that caches never serve the previous image. */
  async setThumbnail(
    userId: string,
    publicId: string,
    image: Buffer,
  ): Promise<VideoResponseDto> {
    const video = await this.findOwned(userId, publicId);
    const { extension, contentType } = imageType(image);
    const suffix = randomBytes(8).toString('hex');
    const key = `videos/${video.id}/custom-thumbnail-${suffix}.${extension}`;

    await this.storage.putObject(key, image, contentType);
    const updated = await this.videos.update(video.id, {
      custom_thumbnail_key: key,
    });
    // The draft may have been aborted while the image was being sent.
    if (!updated.affected) {
      await this.storage.deleteObject(key);
      throw new VideoNotFoundException();
    }
    if (video.custom_thumbnail_key) {
      await this.storage.deleteObject(video.custom_thumbnail_key);
    }
    return this.present(video.id);
  }

  private findOwned(userId: string, publicId: string): Promise<Video> {
    return findOwnedVideo(this.videos, this.channelsService, userId, publicId);
  }

  private present(videoId: string): Promise<VideoResponseDto> {
    return loadOwnerVideo(this.videos, this.storage, videoId);
  }
}
