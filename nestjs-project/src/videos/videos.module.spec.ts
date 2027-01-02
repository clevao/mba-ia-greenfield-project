import { Category } from '../categories/entities/category.entity';
import { BullModule, getQueueToken } from '@nestjs/bullmq';
import { ConfigModule } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { getRepositoryToken, TypeOrmModule } from '@nestjs/typeorm';
import { RefreshToken } from '../auth/entities/refresh-token.entity';
import { VerificationToken } from '../auth/entities/verification-token.entity';
import { Channel } from '../channels/entities/channel.entity';
import storageConfig from '../config/storage.config';
import { createTestDataSource } from '../test/create-test-data-source';
import { User } from '../users/entities/user.entity';
import { Video } from './entities/video.entity';
import { ChannelVideosService } from './channel-videos.service';
import { VideoUploadService } from './video-upload.service';
import { REDIS_CLIENT } from './redis.provider';
import { WatchService } from './watch.service';
import { VIDEO_PROCESSING_QUEUE } from './videos.constants';
import { VideosModule } from './videos.module';

const ALL_ENTITIES = [
  User,
  Channel,
  RefreshToken,
  VerificationToken,
  Video,
  Category,
];

describe('VideosModule', () => {
  it('should compile with the repository, the queue and the services', async () => {
    const module = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({ isGlobal: true, load: [storageConfig] }),
        BullModule.forRoot({ connection: { host: 'redis', port: 6379 } }),
        TypeOrmModule.forRoot(createTestDataSource(ALL_ENTITIES).options),
        VideosModule,
      ],
    }).compile();

    expect(module.get(getRepositoryToken(Video))).toBeDefined();
    expect(module.get(getQueueToken(VIDEO_PROCESSING_QUEUE))).toBeDefined();
    expect(module.get(VideoUploadService)).toBeDefined();
    expect(module.get(ChannelVideosService)).toBeDefined();
    expect(module.get(WatchService)).toBeDefined();
    expect(module.get(REDIS_CLIENT, { strict: false })).toBeDefined();
    await module.close();
  }, 30000);
});
