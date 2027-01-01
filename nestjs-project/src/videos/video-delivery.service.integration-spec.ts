import { Category } from '../categories/entities/category.entity';
import { BullModule } from '@nestjs/bullmq';
import { ConfigModule } from '@nestjs/config';
import { Test, type TestingModule } from '@nestjs/testing';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { RefreshToken } from '../auth/entities/refresh-token.entity';
import { VerificationToken } from '../auth/entities/verification-token.entity';
import { Channel } from '../channels/entities/channel.entity';
import { VideoNotFoundException } from '../common/exceptions/domain.exception';
import storageConfig from '../config/storage.config';
import { StorageService } from '../storage/storage.service';
import {
  cleanAllTables,
  createTestDataSource,
} from '../test/create-test-data-source';
import { PLAYBACK_CONTENT, seedReadyVideo } from '../test/seed-ready-video';
import { User } from '../users/entities/user.entity';
import { Video } from './entities/video.entity';
import { VideoDeliveryService } from './video-delivery.service';
import { VideosModule } from './videos.module';

const ALL_ENTITIES = [
  User,
  Channel,
  RefreshToken,
  VerificationToken,
  Video,
  Category,
];

describe('VideoDeliveryService (integration)', () => {
  let module: TestingModule;
  let service: VideoDeliveryService;
  let storage: StorageService;
  let dataSource: DataSource;

  async function createOwner(name: string) {
    const user = await dataSource
      .getRepository(User)
      .save({ email: `${name}@example.com`, password: 'hashed' });
    const channel = await dataSource
      .getRepository(Channel)
      .save({ name, nickname: name, user_id: user.id });
    return { userId: user.id, channelId: channel.id };
  }

  beforeAll(async () => {
    module = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({ isGlobal: true, load: [storageConfig] }),
        BullModule.forRoot({
          connection: { host: 'redis', port: 6379 },
          prefix: process.env.QUEUE_PREFIX,
        }),
        TypeOrmModule.forRoot(createTestDataSource(ALL_ENTITIES).options),
        VideosModule,
      ],
    }).compile();
    await module.init();
    service = module.get(VideoDeliveryService);
    storage = module.get(StorageService, { strict: false });
    dataSource = module.get(DataSource);
  });

  afterAll(async () => {
    await cleanAllTables(dataSource);
    await module.close();
  });

  beforeEach(async () => {
    await cleanAllTables(dataSource);
  });

  it('should sign a playback URL for the processed file', async () => {
    const owner = await createOwner('owner');
    const video = await seedReadyVideo(dataSource, storage, owner.channelId);

    const { url } = await service.getStreamUrl(owner.userId, video.public_id);

    expect(await (await fetch(url)).text()).toBe(PLAYBACK_CONTENT);
  });

  it('should prefer the custom thumbnail and expose the new fields', async () => {
    const owner = await createOwner('owner');
    const video = await seedReadyVideo(dataSource, storage, owner.channelId);
    await dataSource.getRepository(Video).update(video.id, {
      description: 'about',
      custom_thumbnail_key: video.playback_key,
    });

    const result = await service.getVideo(owner.userId, video.public_id);

    expect(result).toMatchObject({
      description: 'about',
      category: null,
      visibility: 'public',
      published_at: null,
    });
    expect(await (await fetch(result.thumbnail_url!)).text()).toBe(
      PLAYBACK_CONTENT,
    );
  });

  it('should not find the video of another channel', async () => {
    const owner = await createOwner('owner');
    const other = await createOwner('other');
    const video = await seedReadyVideo(dataSource, storage, owner.channelId);

    await expect(
      service.getVideo(other.userId, video.public_id),
    ).rejects.toThrow(VideoNotFoundException);
  });
});
