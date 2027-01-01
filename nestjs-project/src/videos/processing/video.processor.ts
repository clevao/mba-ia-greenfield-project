import { OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { type Job, UnrecoverableError } from 'bullmq';
import { mkdtemp, rm } from 'fs/promises';
import { tmpdir } from 'os';
import { join } from 'path';
import { Repository } from 'typeorm';
import { StorageService } from '../../storage/storage.service';
import { Video, VideoStatus } from '../entities/video.entity';
import {
  VIDEO_PROCESSING_QUEUE,
  type VideoProcessJobData,
} from '../videos.constants';
import {
  FfmpegService,
  InvalidVideoError,
  type VideoMetadata,
} from './ffmpeg.service';

const THUMBNAIL_POSITION = 0.1;
const INVALID_VIDEO_REASON = 'The file is not a valid video';
const PROCESSING_FAILED_REASON = 'The video could not be processed';

@Processor(VIDEO_PROCESSING_QUEUE)
export class VideoProcessor extends WorkerHost {
  private readonly logger = new Logger(VideoProcessor.name);

  constructor(
    @InjectRepository(Video)
    private readonly videos: Repository<Video>,
    private readonly storage: StorageService,
    private readonly ffmpeg: FfmpegService,
  ) {
    super();
  }

  /** Delivery is at-least-once: running it again must be harmless. */
  async process(job: Job<VideoProcessJobData>): Promise<void> {
    const video = await this.videos.findOneBy({ id: job.data.videoId });
    if (video?.status !== VideoStatus.PROCESSING) return;

    const directory = await mkdtemp(join(tmpdir(), 'video-'));
    try {
      await this.processIn(directory, video);
    } catch (error) {
      if (error instanceof InvalidVideoError) {
        this.logger.warn(`Video ${video.id} is invalid: ${error.message}`);
        throw new UnrecoverableError(INVALID_VIDEO_REASON);
      }
      throw error;
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  }

  @OnWorkerEvent('failed')
  async onFailed(job: Job<VideoProcessJobData>, error: Error): Promise<void> {
    const invalid = error.name === 'UnrecoverableError';
    const exhausted = job.attemptsMade >= (job.opts.attempts ?? 1);
    if (!invalid && !exhausted) return;

    this.logger.error(`Video ${job.data.videoId} failed: ${error.message}`);
    // The draft and the original file are kept.
    await this.videos.update(
      { id: job.data.videoId, status: VideoStatus.PROCESSING },
      {
        status: VideoStatus.FAILED,
        failure_reason: invalid
          ? INVALID_VIDEO_REASON
          : PROCESSING_FAILED_REASON,
      },
    );
  }

  private async processIn(directory: string, video: Video): Promise<void> {
    const original = join(directory, 'original');
    const playback = join(directory, 'playback.mp4');
    const thumbnail = join(directory, 'thumbnail.jpg');

    await this.storage.downloadToFile(video.original_key, original);
    const metadata = await this.ffmpeg.probe(original);

    await this.ffmpeg.createPlayback(original, playback, {
      remux: canRemux(metadata),
    });
    await this.ffmpeg.createThumbnail(
      playback,
      thumbnail,
      metadata.durationSeconds * THUMBNAIL_POSITION,
    );

    const playbackKey = `videos/${video.id}/playback.mp4`;
    const thumbnailKey = `videos/${video.id}/thumbnail.jpg`;
    await this.storage.uploadFile(playbackKey, playback, 'video/mp4');
    await this.storage.uploadFile(thumbnailKey, thumbnail, 'image/jpeg');

    await this.videos.update(
      { id: video.id, status: VideoStatus.PROCESSING },
      {
        status: VideoStatus.READY,
        failure_reason: null,
        playback_key: playbackKey,
        thumbnail_key: thumbnailKey,
        duration_seconds: metadata.durationSeconds,
        width: metadata.width,
        height: metadata.height,
        video_codec: metadata.videoCodec,
        audio_codec: metadata.audioCodec,
      },
    );
  }
}

function canRemux({ videoCodec, audioCodec }: VideoMetadata): boolean {
  return videoCodec === 'h264' && (audioCodec === null || audioCodec === 'aac');
}
