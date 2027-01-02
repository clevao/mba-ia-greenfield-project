import { Inject, Injectable } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Not, Repository } from 'typeorm';
import storageConfig from '../config/storage.config';
import { StorageService } from '../storage/storage.service';
import { VideoUrlResponseDto } from './dto/video-response.dto';
import {
  SuggestedVideoDto,
  SuggestedVideoListDto,
  WatchVideoDto,
} from './dto/watch-response.dto';
import { Video, VideoStatus, VideoVisibility } from './entities/video.entity';
import { findWatchableVideo } from './find-watchable-video';
import { thumbnailKey } from './owner-video';
import { sanitizeFilename } from './sanitize-filename';

const SUGGESTIONS_LIMIT = 12;

/** What any visitor can do with a published video. */
@Injectable()
export class WatchService {
  constructor(
    @InjectRepository(Video)
    private readonly videos: Repository<Video>,
    private readonly storage: StorageService,
    @Inject(storageConfig.KEY)
    private readonly config: ConfigType<typeof storageConfig>,
  ) {}

  async getVideo(publicId: string): Promise<WatchVideoDto> {
    const video = await findWatchableVideo(this.videos, publicId);
    const lifetime = this.config.playbackUrlExpirationSeconds;
    const playbackExpiresAt = this.expiresIn(lifetime);
    return {
      public_id: video.public_id,
      title: video.title,
      description: video.description,
      category: video.category
        ? { id: video.category.id, name: video.category.name }
        : null,
      channel: {
        name: video.channel.name,
        nickname: video.channel.nickname,
      },
      duration_seconds: video.duration_seconds,
      width: video.width,
      height: video.height,
      thumbnail_url: await this.thumbnailUrl(video),
      published_at: video.published_at!.toISOString(),
      views_count: video.view_count,
      playback_url: await this.storage.getDownloadUrl(video.playback_key!, {
        expiresInSeconds: lifetime,
      }),
      playback_expires_at: playbackExpiresAt,
    };
  }

  async getDownloadUrl(publicId: string): Promise<VideoUrlResponseDto> {
    const video = await findWatchableVideo(this.videos, publicId);
    const expiresAt = this.expiresIn(this.config.urlExpirationSeconds);
    return {
      url: await this.storage.getDownloadUrl(video.original_key, {
        filename: sanitizeFilename(video.original_filename),
      }),
      expires_at: expiresAt,
    };
  }

  /** Public videos of the same category, newest first. */
  async getSuggestions(publicId: string): Promise<SuggestedVideoListDto> {
    const current = await findWatchableVideo(this.videos, publicId);
    if (!current.category_id) return { items: [] };

    const videos = await this.videos.find({
      where: {
        id: Not(current.id),
        category_id: current.category_id,
        status: VideoStatus.READY,
        visibility: VideoVisibility.PUBLIC,
        published_at: Not(IsNull()),
      },
      relations: { channel: true },
      order: { published_at: 'DESC', id: 'DESC' },
      take: SUGGESTIONS_LIMIT,
    });
    return {
      items: await Promise.all(videos.map((video) => this.toSuggestion(video))),
    };
  }

  private async toSuggestion(video: Video): Promise<SuggestedVideoDto> {
    return {
      public_id: video.public_id,
      title: video.title,
      thumbnail_url: await this.thumbnailUrl(video),
      duration_seconds: video.duration_seconds,
      published_at: video.published_at!.toISOString(),
      views_count: video.view_count,
      channel: {
        name: video.channel.name,
        nickname: video.channel.nickname,
      },
    };
  }

  private async thumbnailUrl(video: Video): Promise<string | null> {
    const key = thumbnailKey(video);
    return key ? this.storage.getDownloadUrl(key) : null;
  }

  private expiresIn(seconds: number): string {
    return new Date(Date.now() + seconds * 1000).toISOString();
  }
}
