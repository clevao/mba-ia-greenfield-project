import { Inject, Injectable, OnApplicationShutdown } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Redis } from 'ioredis';
import { Repository } from 'typeorm';
import queueConfig from '../config/queue.config';
import { Video } from './entities/video.entity';
import { findWatchableVideo } from './find-watchable-video';
import { REDIS_CLIENT } from './redis.provider';

const REPEATED_VIEW_WINDOW_SECONDS = 60 * 60;

@Injectable()
export class ViewCountService implements OnApplicationShutdown {
  constructor(
    @InjectRepository(Video)
    private readonly videos: Repository<Video>,
    @Inject(REDIS_CLIENT)
    private readonly redis: Redis,
    @Inject(queueConfig.KEY)
    private readonly config: ConfigType<typeof queueConfig>,
  ) {}

  /** Counts one view per viewer and video within the window. */
  async register(publicId: string, viewerId: string): Promise<void> {
    const video = await findWatchableVideo(this.videos, publicId);
    const key = `${this.config.prefix}:view:${video.public_id}:${viewerId}`;
    const stored = await this.redis.set(
      key,
      '1',
      'EX',
      REPEATED_VIEW_WINDOW_SECONDS,
      'NX',
    );
    if (stored === 'OK') {
      await this.videos.increment({ id: video.id }, 'view_count', 1);
    }
  }

  async onApplicationShutdown(): Promise<void> {
    await this.redis.quit();
  }
}
