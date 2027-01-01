import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Category } from '../../categories/entities/category.entity';
import { Channel } from '../../channels/entities/channel.entity';
import { StorageModule } from '../../storage/storage.module';
import { User } from '../../users/entities/user.entity';
import { Video } from '../entities/video.entity';
import {
  UPLOADS_CLEANUP_QUEUE,
  VIDEO_PROCESSING_QUEUE,
} from '../videos.constants';
import { FfmpegService } from './ffmpeg.service';
import { UploadCleanupProcessor } from './upload-cleanup.processor';
import { VideoProcessor } from './video.processor';

@Module({
  imports: [
    // Category, Channel and User are here because Video's relations reach them.
    TypeOrmModule.forFeature([Video, Category, Channel, User]),
    BullModule.registerQueue(
      { name: VIDEO_PROCESSING_QUEUE },
      { name: UPLOADS_CLEANUP_QUEUE },
    ),
    StorageModule,
  ],
  providers: [FfmpegService, VideoProcessor, UploadCleanupProcessor],
})
export class VideoProcessingModule {}
