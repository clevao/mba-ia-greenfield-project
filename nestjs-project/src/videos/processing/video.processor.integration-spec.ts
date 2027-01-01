import { Category } from '../../categories/entities/category.entity';
import { BullModule } from '@nestjs/bullmq';
import { ConfigModule } from '@nestjs/config';
import { Test, type TestingModule } from '@nestjs/testing';
import { TypeOrmModule } from '@nestjs/typeorm';
import { type Job, UnrecoverableError } from 'bullmq';
import { randomUUID } from 'crypto';
import { mkdtemp, readFile, rm, writeFile } from 'fs/promises';
import { tmpdir } from 'os';
import { join } from 'path';
import { DataSource } from 'typeorm';
import { RefreshToken } from '../../auth/entities/refresh-token.entity';
import { VerificationToken } from '../../auth/entities/verification-token.entity';
import { Channel } from '../../channels/entities/channel.entity';
import storageConfig from '../../config/storage.config';
import { StorageService } from '../../storage/storage.service';
import { createSampleVideo } from '../../test/create-sample-video';
import {
  cleanAllTables,
  createTestDataSource,
} from '../../test/create-test-data-source';
import { User } from '../../users/entities/user.entity';
import { Video, VideoStatus } from '../entities/video.entity';
import type { VideoProcessJobData } from '../videos.constants';
import { VideoProcessingModule } from './video-processing.module';
import { VideoProcessor } from './video.processor';

const ALL_ENTITIES = [
  User,
  Channel,
  RefreshToken,
  VerificationToken,
  Video,
  Category,
];

describe('VideoProcessor (integration)', () => {
  let module: TestingModule;
  let processor: VideoProcessor;
  let storage: StorageService;
  let dataSource: DataSource;
  let channel: Channel;
  let directory: string;
  const keys: string[] = [];

  const videos = () => dataSource.getRepository(Video);
  const job = (videoId: string) =>
    ({ data: { videoId } }) as Job<VideoProcessJobData>;

  async function givenUploaded(file: string): Promise<Video> {
    const id = randomUUID();
    const key = `videos/${id}/original`;
    keys.push(key, `videos/${id}/playback.mp4`, `videos/${id}/thumbnail.jpg`);
    await storage.uploadFile(key, file, 'video/mp4');
    return videos().save({
      id,
      public_id: id.slice(0, 11),
      channel_id: channel.id,
      title: 'sample',
      original_filename: 'sample.mp4',
      content_type: 'video/mp4',
      size_bytes: (await readFile(file)).length,
      original_key: key,
      status: VideoStatus.PROCESSING,
    });
  }

  async function download(key: string): Promise<Buffer> {
    const target = join(directory, 'downloaded');
    await storage.downloadToFile(key, target);
    return readFile(target);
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
    // No `init()`: the jobs are run by the test, not by a live worker.
    processor = module.get(VideoProcessor);
    storage = module.get(StorageService);
    await storage.onModuleInit();
    dataSource = module.get(DataSource);
    directory = await mkdtemp(join(tmpdir(), 'processor-spec-'));
    await createSampleVideo(join(directory, 'sample.mp4'), 'mp4');
    await createSampleVideo(join(directory, 'sample.webm'), 'webm');
  });

  afterAll(async () => {
    await Promise.all(keys.map((key) => storage.deleteObject(key)));
    await cleanAllTables(dataSource);
    await rm(directory, { recursive: true, force: true });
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

  it('should make an H.264 MP4 ready with metadata and thumbnail', async () => {
    const uploaded = await givenUploaded(join(directory, 'sample.mp4'));

    await processor.process(job(uploaded.id));

    const video = await videos().findOneByOrFail({ id: uploaded.id });
    expect(video).toMatchObject({
      status: VideoStatus.READY,
      width: 320,
      height: 240,
      video_codec: 'h264',
      audio_codec: 'aac',
      thumbnail_key: `videos/${video.id}/thumbnail.jpg`,
    });
    expect(video.duration_seconds).toBeCloseTo(2, 0);
    expect(await storage.getObjectSize(video.thumbnail_key!)).toBeGreaterThan(
      0,
    );
    const original = await readFile(join(directory, 'sample.mp4'));
    expect((await download(video.original_key)).equals(original)).toBe(true);
  });

  it('should produce an MP4 playback file for a WebM, index first', async () => {
    const uploaded = await givenUploaded(join(directory, 'sample.webm'));

    await processor.process(job(uploaded.id));

    const video = await videos().findOneByOrFail({ id: uploaded.id });
    expect(video).toMatchObject({
      status: VideoStatus.READY,
      video_codec: 'vp8',
    });
    const playback = await download(video.playback_key!);
    expect(playback.subarray(4, 8).toString()).toBe('ftyp');
    expect(playback.indexOf('moov')).toBeLessThan(playback.indexOf('mdat'));
  });

  it('should keep the record and original of an invalid file', async () => {
    const file = join(directory, 'text.mp4');
    await writeFile(file, 'this is not a video');
    const uploaded = await givenUploaded(file);

    const failure = await processor
      .process(job(uploaded.id))
      .catch((error: Error) => error);
    expect(failure).toBeInstanceOf(UnrecoverableError);
    await processor.onFailed(
      {
        ...job(uploaded.id),
        attemptsMade: 1,
        opts: { attempts: 3 },
      } as Job<VideoProcessJobData>,
      failure as Error,
    );

    const video = await videos().findOneByOrFail({ id: uploaded.id });
    expect(video.status).toBe(VideoStatus.FAILED);
    expect(video.failure_reason).toBe('The file is not a valid video');
    expect(await storage.getObjectSize(video.original_key)).toBeGreaterThan(0);
  });

  it('should leave the same result when the job runs twice', async () => {
    const uploaded = await givenUploaded(join(directory, 'sample.mp4'));

    await processor.process(job(uploaded.id));
    const first = await videos().findOneByOrFail({ id: uploaded.id });
    await processor.process(job(uploaded.id));

    expect(await videos().findOneByOrFail({ id: uploaded.id })).toEqual(first);
  });
});
