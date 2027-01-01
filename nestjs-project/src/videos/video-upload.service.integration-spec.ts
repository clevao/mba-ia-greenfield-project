import { Category } from '../categories/entities/category.entity';
import { BullModule, getQueueToken } from '@nestjs/bullmq';
import { ConfigModule } from '@nestjs/config';
import { Test, type TestingModule } from '@nestjs/testing';
import { TypeOrmModule } from '@nestjs/typeorm';
import type { Queue } from 'bullmq';
import { randomBytes } from 'crypto';
import { DataSource } from 'typeorm';
import { RefreshToken } from '../auth/entities/refresh-token.entity';
import { VerificationToken } from '../auth/entities/verification-token.entity';
import { Channel } from '../channels/entities/channel.entity';
import { InvalidUploadStateException } from '../common/exceptions/domain.exception';
import storageConfig from '../config/storage.config';
import {
  cleanAllTables,
  createTestDataSource,
} from '../test/create-test-data-source';
import { StorageService } from '../storage/storage.service';
import { User } from '../users/entities/user.entity';
import { Video, VideoStatus } from './entities/video.entity';
import { VideoUploadService } from './video-upload.service';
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
const PART_SIZE = 5 * 1024 * 1024;

describe('VideoUploadService (integration)', () => {
  let module: TestingModule;
  let service: VideoUploadService;
  let dataSource: DataSource;
  let queue: Queue;
  let userId: string;
  const content = randomBytes(PART_SIZE + 1024);
  const request = {
    filename: 'holiday.mp4',
    content_type: 'video/mp4',
    size_bytes: content.length,
  };

  const sendParts = async (parts: { part_number: number; url: string }[]) => {
    const completed: { part_number: number; etag: string }[] = [];
    for (const { part_number, url } of parts) {
      const start = (part_number - 1) * PART_SIZE;
      const response = await fetch(url, {
        method: 'PUT',
        body: new Uint8Array(content.subarray(start, start + PART_SIZE)),
      });
      completed.push({ part_number, etag: response.headers.get('etag')! });
    }
    return completed;
  };

  beforeAll(async () => {
    process.env.STORAGE_PART_SIZE = String(PART_SIZE);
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
    service = module.get(VideoUploadService);
    dataSource = module.get(DataSource);
    queue = module.get<Queue>(getQueueToken(VIDEO_PROCESSING_QUEUE));
  });

  afterAll(async () => {
    await queue.obliterate({ force: true });
    await cleanAllTables(dataSource);
    await module.close();
  });

  beforeEach(async () => {
    await queue.obliterate({ force: true });
    await cleanAllTables(dataSource);
    const user = await dataSource
      .getRepository(User)
      .save({ email: 'owner@example.com', password: 'hashed' });
    userId = user.id;
    await dataSource
      .getRepository(Channel)
      .save({ name: 'owner', nickname: 'owner', user_id: userId });
  });

  it('should create a draft with an upload in the storage', async () => {
    const created = await service.create(userId, request);

    const video = await dataSource
      .getRepository(Video)
      .findOneByOrFail({ public_id: created.public_id });
    expect(video).toMatchObject({
      title: 'holiday',
      status: VideoStatus.DRAFT,
      original_key: `videos/${video.id}/original`,
    });
    expect(video.upload_id).toEqual(expect.any(String));
    expect(created.part_count).toBe(2);
  });

  it('should complete the upload and publish one job', async () => {
    const created = await service.create(userId, request);
    const parts = await sendParts(created.parts);

    await service.complete(userId, created.public_id, { parts });

    const video = await dataSource
      .getRepository(Video)
      .findOneByOrFail({ public_id: created.public_id });
    expect(video.status).toBe(VideoStatus.PROCESSING);
    expect(video.upload_id).toBeNull();
    const job = await queue.getJob(video.id);
    expect(job?.data).toEqual({ videoId: video.id });
    await dataSource.getRepository(Video).delete(video.id);
  });

  it('should publish a single job for concurrent completions', async () => {
    const created = await service.create(userId, request);
    const parts = await sendParts(created.parts);

    const results = await Promise.allSettled([
      service.complete(userId, created.public_id, { parts }),
      service.complete(userId, created.public_id, { parts }),
    ]);

    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    const rejected = results.find((r) => r.status === 'rejected');
    expect(rejected?.reason).toBeInstanceOf(InvalidUploadStateException);
    expect(await queue.getWaitingCount()).toBe(1);
  });

  it('should delete the custom thumbnail on abort', async () => {
    const storage = module.get(StorageService, { strict: false });
    const created = await service.create(userId, request);
    const key = 'abort-thumbnail-test';
    await storage.putObject(key, Buffer.from('image'), 'image/png');
    await dataSource
      .getRepository(Video)
      .update({ public_id: created.public_id }, { custom_thumbnail_key: key });

    await service.abort(userId, created.public_id);

    expect(await storage.getObjectSize(key)).toBeNull();
  });

  it('should remove the draft on abort', async () => {
    const created = await service.create(userId, request);

    await service.abort(userId, created.public_id);

    expect(await dataSource.getRepository(Video).count()).toBe(0);
  });
});
