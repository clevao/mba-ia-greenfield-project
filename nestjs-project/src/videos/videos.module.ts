import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CategoriesModule } from '../categories/categories.module';
import { ChannelsModule } from '../channels/channels.module';
import queueConfig from '../config/queue.config';
import { StorageModule } from '../storage/storage.module';
import { Video } from './entities/video.entity';
import { ChannelVideosController } from './channel-videos.controller';
import { ChannelVideosService } from './channel-videos.service';
import { redisProvider } from './redis.provider';
import { VideoDeliveryService } from './video-delivery.service';
import { VideoEditService } from './video-edit.service';
import { VideoUploadService } from './video-upload.service';
import { ViewCountService } from './view-count.service';
import { VIDEO_PROCESSING_QUEUE } from './videos.constants';
import { VideosController } from './videos.controller';
import { WatchController } from './watch.controller';
import { WatchService } from './watch.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([Video]),
    ConfigModule.forFeature(queueConfig),
    BullModule.registerQueue({ name: VIDEO_PROCESSING_QUEUE }),
    CategoriesModule,
    ChannelsModule,
    StorageModule,
  ],
  controllers: [VideosController, ChannelVideosController, WatchController],
  providers: [
    VideoUploadService,
    VideoDeliveryService,
    VideoEditService,
    ChannelVideosService,
    WatchService,
    ViewCountService,
    redisProvider,
  ],
})
export class VideosModule {}
