import { Category } from '../../categories/entities/category.entity';
import { BullModule, getQueueToken } from '@nestjs/bullmq';
import { ConfigModule } from '@nestjs/config';
import { Test, type TestingModule } from '@nestjs/testing';
import { TypeOrmModule } from '@nestjs/typeorm';
import type { Queue } from 'bullmq';
import { randomUUID } from 'crypto';
import { DataSource } from 'typeorm';
import { RefreshToken } from '../../auth/entities/refresh-token.entity';
import { VerificationToken } from '../../auth/entities/verification-token.entity';
import { Channel } from '../../channels/entities/channel.entity';
import storageConfig from '../../config/storage.config';
import { StorageService } from '../../storage/storage.service';
import {
  cleanAllTables,
  createTestDataSource,
} from '../../test/create-test-data-source';
import { User } from '../../users/entities/user.entity';
import { Video, VideoStatus } from '../entities/video.entity';
import { UPLOADS_CLEANUP_QUEUE } from '../videos.constants';
import { UploadCleanupProcessor } from './upload-cleanup.processor';
import { VideoProcessingModule } from './video-processing.module';

const ALL_ENTITIES = [
  User,
  Channel,
  RefreshToken,
  VerificationToken,
  Video,
  Category,
];
const HOUR = 60 * 60 * 1000;

describe('UploadCleanupProcessor (integration)', () => {
  let module: TestingModule;
  let processor: UploadCleanupProcessor;
  let storage: StorageService;
  let dataSource: DataSource;
  let queue: Queue;
  let channel: Channel;

  const videos = () => dataSource.getRepository(Video);

  async function givenVideo(status: VideoStatus, ageInHours: number) {
    const id = randomUUID();
    const key = `videos/${id}/original`;
    const uploadId = await storage.createMultipartUpload(key, 'video/mp4');
    await videos().insert({
      id,
      public_id: id.slice(0, 11),
      channel_id: channel.id,
      title: 'sample',
      original_filename: 'sample.mp4',
      content_type: 'video/mp4',
      size_bytes: 10,
      original_key: key,
      upload_id: uploadId,
      status,
      created_at: new Date(Date.now() - ageInHours * HOUR),
    });
    return { id, key, uploadId };
  }

  /** Whether the storage still accepts the upload being completed. */
  async function canComplete(key: string, uploadId: string): Promise<boolean> {
    const url = await storage.getPartUploadUrl(key, uploadId, 1);
    const response = await fetch(url, { method: 'PUT', body: 'part' });
    return storage
      .completeMultipartUpload(key, uploadId, [
        { partNumber: 1, etag: response.headers.get('etag') ?? '"x"' },
      ])
      .then(
        () => true,
        () => false,
      );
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
        VideoProcessingModule,
      ],
    }).compile();
    // No `init()`: the job is run by the test, not by a live worker.
    processor = module.get(UploadCleanupProcessor);
    storage = module.get(StorageService);
    await storage.onModuleInit();
    dataSource = module.get(DataSource);
    queue = module.get<Queue>(getQueueToken(UPLOADS_CLEANUP_QUEUE));
  });

  afterAll(async () => {
    await queue.obliterate({ force: true });
    await cleanAllTables(dataSource);
    await module.close();
  });

  beforeEach(async () => {
    await cleanAllTables(dataSource);
    const user = await dataSource
      .getRepository(User)
      .save({ email: 'owner@example.com', password: 'hashed' });
    channel = await dataSource
      .getRepository(Channel)
      .save({ name: 'owner', nickname: 'owner', user_id: user.id });
  });

  it('should remove a draft older than 24 hours and abort its upload', async () => {
    const old = await givenVideo(VideoStatus.DRAFT, 25);

    await processor.process();

    expect(await videos().findOneBy({ id: old.id })).toBeNull();
    expect(await canComplete(old.key, old.uploadId)).toBe(false);
  });

  it('should delete the custom thumbnail of a removed draft', async () => {
    const old = await givenVideo(VideoStatus.DRAFT, 25);
    const key = `${old.key}-thumbnail`;
    await storage.putObject(key, Buffer.from('image'), 'image/png');
    await videos().update(
      { original_key: old.key },
      { custom_thumbnail_key: key },
    );

    await processor.process();

    expect(await storage.getObjectSize(key)).toBeNull();
  });

  it('should keep recent drafts and videos in other statuses', async () => {
    const recent = await givenVideo(VideoStatus.DRAFT, 23);
    await givenVideo(VideoStatus.PROCESSING, 25);
    await givenVideo(VideoStatus.READY, 25);
    await givenVideo(VideoStatus.FAILED, 25);

    await processor.process();

    expect(await videos().count()).toBe(4);
    expect(await canComplete(recent.key, recent.uploadId)).toBe(true);
    await storage.deleteObject(recent.key);
  });

  it('should keep a single hourly schedule', async () => {
    await processor.onApplicationBootstrap();
    await processor.onApplicationBootstrap();

    const schedulers = await queue.getJobSchedulers();

    expect(schedulers).toHaveLength(1);
    expect(schedulers[0]).toMatchObject({
      key: 'uploads.cleanup',
      every: HOUR,
    });
  });
});
