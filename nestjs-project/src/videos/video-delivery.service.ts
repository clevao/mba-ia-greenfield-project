import { Inject, Injectable } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ChannelsService } from '../channels/channels.service';
import { VideoNotReadyException } from '../common/exceptions/domain.exception';
import storageConfig from '../config/storage.config';
import { StorageService } from '../storage/storage.service';
import {
  VideoResponseDto,
  VideoUrlResponseDto,
} from './dto/video-response.dto';
import { Video, VideoStatus } from './entities/video.entity';
import { findOwnedVideo } from './find-owned-video';

@Injectable()
export class VideoDeliveryService {
  constructor(
    @InjectRepository(Video)
    private readonly videos: Repository<Video>,
    private readonly channelsService: ChannelsService,
    private readonly storage: StorageService,
    @Inject(storageConfig.KEY)
    private readonly config: ConfigType<typeof storageConfig>,
  ) {}

  async getVideo(userId: string, publicId: string): Promise<VideoResponseDto> {
    const video = await this.findOwned(userId, publicId);
    return {
      public_id: video.public_id,
      title: video.title,
      status: video.status,
      failure_reason: video.failure_reason,
      duration_seconds: video.duration_seconds,
      width: video.width,
      height: video.height,
      video_codec: video.video_codec,
      audio_codec: video.audio_codec,
      thumbnail_url: video.thumbnail_key
        ? await this.storage.getDownloadUrl(video.thumbnail_key)
        : null,
      created_at: video.created_at.toISOString(),
    };
  }

  async getStreamUrl(
    userId: string,
    publicId: string,
  ): Promise<VideoUrlResponseDto> {
    const video = await this.findReady(userId, publicId);
    const expiresAt = this.expiresAt();
    return {
      url: await this.storage.getDownloadUrl(video.playback_key!),
      expires_at: expiresAt,
    };
  }

  async getDownloadUrl(
    userId: string,
    publicId: string,
  ): Promise<VideoUrlResponseDto> {
    const video = await this.findReady(userId, publicId);
    const expiresAt = this.expiresAt();
    return {
      url: await this.storage.getDownloadUrl(video.original_key, {
        filename: sanitizeFilename(video.original_filename),
      }),
      expires_at: expiresAt,
    };
  }

  private findOwned(userId: string, publicId: string): Promise<Video> {
    return findOwnedVideo(this.videos, this.channelsService, userId, publicId);
  }

  private async findReady(userId: string, publicId: string): Promise<Video> {
    const video = await this.findOwned(userId, publicId);
    if (video.status !== VideoStatus.READY) throw new VideoNotReadyException();
    return video;
  }

  private expiresAt(): string {
    return new Date(
      Date.now() + this.config.urlExpirationSeconds * 1000,
    ).toISOString();
  }
}

/** Keeps only a plain file name: no path and no control characters. */
function sanitizeFilename(filename: string): string {
  return filename.replace(/[\p{Cc}/\\]/gu, '_');
}
