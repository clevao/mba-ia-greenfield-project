import { InjectQueue, Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger, type OnApplicationBootstrap } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { Queue } from 'bullmq';
import { LessThan, Repository } from 'typeorm';
import { StorageService } from '../../storage/storage.service';
import { Video, VideoStatus } from '../entities/video.entity';
import {
  ABANDONED_UPLOAD_AGE_MS,
  UPLOADS_CLEANUP_INTERVAL_MS,
  UPLOADS_CLEANUP_JOB,
  UPLOADS_CLEANUP_QUEUE,
} from '../videos.constants';

@Processor(UPLOADS_CLEANUP_QUEUE)
export class UploadCleanupProcessor
  extends WorkerHost
  implements OnApplicationBootstrap
{
  private readonly logger = new Logger(UploadCleanupProcessor.name);

  constructor(
    @InjectRepository(Video)
    private readonly videos: Repository<Video>,
    private readonly storage: StorageService,
    @InjectQueue(UPLOADS_CLEANUP_QUEUE)
    private readonly queue: Queue,
  ) {
    super();
  }

  /** Idempotent: restarting the worker does not add a second schedule. */
  async onApplicationBootstrap(): Promise<void> {
    await this.queue.upsertJobScheduler(
      UPLOADS_CLEANUP_JOB,
      { every: UPLOADS_CLEANUP_INTERVAL_MS },
      {
        name: UPLOADS_CLEANUP_JOB,
        data: {},
        opts: { removeOnComplete: true, removeOnFail: 100 },
      },
    );
  }

  /** Removes drafts whose upload was never completed. */
  async process(): Promise<void> {
    const abandoned = await this.videos.findBy({
      status: VideoStatus.DRAFT,
      created_at: LessThan(new Date(Date.now() - ABANDONED_UPLOAD_AGE_MS)),
    });

    for (const video of abandoned) {
      try {
        await this.remove(video);
      } catch (error) {
        // Kept for the next run; the other drafts are still cleaned.
        this.logger.error(`Could not remove upload ${video.id}`, error);
      }
    }
  }

  private async remove(video: Video): Promise<void> {
    // The row stays locked until the abort succeeds, so a completion that
    // arrives meanwhile cannot claim it; a failed abort keeps the draft.
    await this.videos.manager.transaction(async (manager) => {
      const removed = await manager.delete(Video, {
        id: video.id,
        status: VideoStatus.DRAFT,
      });
      if (!removed.affected) return;

      if (video.upload_id) await this.abortUpload(video, video.upload_id);
      if (video.custom_thumbnail_key) {
        await this.storage.deleteObject(video.custom_thumbnail_key);
      }
    });
  }

  private async abortUpload(video: Video, uploadId: string): Promise<void> {
    try {
      await this.storage.abortMultipartUpload(video.original_key, uploadId);
    } catch (error) {
      if ((error as Error).name !== 'NoSuchUpload') throw error;
    }
  }
}
