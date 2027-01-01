import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CategoriesModule } from '../categories/categories.module';
import { ChannelsModule } from '../channels/channels.module';
import { StorageModule } from '../storage/storage.module';
import { Video } from './entities/video.entity';
import { ChannelVideosController } from './channel-videos.controller';
import { ChannelVideosService } from './channel-videos.service';
import { VideoDeliveryService } from './video-delivery.service';
import { VideoEditService } from './video-edit.service';
import { VideoUploadService } from './video-upload.service';
import { VIDEO_PROCESSING_QUEUE } from './videos.constants';
import { VideosController } from './videos.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([Video]),
    BullModule.registerQueue({ name: VIDEO_PROCESSING_QUEUE }),
    CategoriesModule,
    ChannelsModule,
    StorageModule,
  ],
  controllers: [VideosController, ChannelVideosController],
  providers: [
    VideoUploadService,
    VideoDeliveryService,
    VideoEditService,
    ChannelVideosService,
  ],
})
export class VideosModule {}
