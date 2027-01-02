import type { TestingModule } from '@nestjs/testing';
import type { Redis } from 'ioredis';
import { DataSource } from 'typeorm';
import queueConfig from '../config/queue.config';
import { cleanAllTables } from '../test/create-test-data-source';
import { seedVideo } from '../test/seed-video';
import {
  createOwner,
  createVideosTestModule,
} from '../test/videos-test-module';
import { Video } from './entities/video.entity';
import { REDIS_CLIENT } from './redis.provider';
import { ViewCountService } from './view-count.service';

describe('ViewCountService (integration)', () => {
  let module: TestingModule;
  let service: ViewCountService;
  let dataSource: DataSource;

  beforeAll(async () => {
    module = await createVideosTestModule();
    service = module.get(ViewCountService);
    dataSource = module.get(DataSource);
  });

  afterAll(async () => {
    await cleanAllTables(dataSource);
    await module.close();
  });

  beforeEach(async () => {
    await cleanAllTables(dataSource);
  });

  it('counts each viewer once within the window', async () => {
    const { channelId } = await createOwner(dataSource, 'owner');
    const video = await seedVideo(dataSource, channelId, {
      published_at: new Date(),
    });

    await service.register(video.public_id, 'first');
    await service.register(video.public_id, 'first');
    await service.register(video.public_id, 'second');

    const stored = await dataSource
      .getRepository(Video)
      .findOneByOrFail({ id: video.id });
    expect(stored.view_count).toBe(2);
    const redis = module.get<Redis>(REDIS_CLIENT, { strict: false });
    const { prefix } = module.get<{ prefix: string }>(queueConfig.KEY, {
      strict: false,
    });
    const ttl = await redis.ttl(`${prefix}:view:${video.public_id}:first`);
    expect(ttl).toBeGreaterThan(0);
    expect(ttl).toBeLessThanOrEqual(3600);
  });
});
