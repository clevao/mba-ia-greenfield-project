import { getQueueToken } from '@nestjs/bullmq';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { ThrottlerStorage, ThrottlerStorageService } from '@nestjs/throttler';
import type { Queue } from 'bullmq';
import { randomBytes } from 'crypto';
import request from 'supertest';
import { App } from 'supertest/types';
import { DataSource } from 'typeorm';
import { AppModule } from '../src/app.module';
import { DomainExceptionFilter } from '../src/common/filters/domain-exception.filter';
import { ValidationExceptionFilter } from '../src/common/filters/validation-exception.filter';
import { MailService } from '../src/mail/mail.service';
import { StorageService } from '../src/storage/storage.service';
import { cleanAllTables } from '../src/test/create-test-data-source';
import { Video } from '../src/videos/entities/video.entity';
import {
  VIDEO_PROCESSING_QUEUE,
  type VideoProcessJobData,
} from '../src/videos/videos.constants';

const PART_SIZE = 5 * 1024 * 1024;
const FILE_SIZE = 11 * 1024 * 1024;

interface UploadBody {
  public_id: string;
  status: string;
  part_size: number;
  part_count: number;
  expires_at: string;
  error: string;
  parts: {
    part_number: number;
    url: string;
    etag: string;
    size_bytes: number;
  }[];
}

describe('Videos upload (e2e)', () => {
  let app: INestApplication<App>;
  let dataSource: DataSource;
  let queue: Queue<VideoProcessJobData>;
  let throttlerStorage: ThrottlerStorageService;
  const content = randomBytes(FILE_SIZE);
  const upload = {
    filename: 'aula.mp4',
    content_type: 'video/mp4',
    size_bytes: FILE_SIZE,
  };

  beforeAll(async () => {
    process.env.STORAGE_PART_SIZE = String(PART_SIZE);
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    app.useGlobalFilters(
      new DomainExceptionFilter(),
      new ValidationExceptionFilter(),
    );
    await app.init();

    dataSource = moduleFixture.get(DataSource);
    queue = moduleFixture.get<Queue<VideoProcessJobData>>(
      getQueueToken(VIDEO_PROCESSING_QUEUE),
    );
    throttlerStorage =
      moduleFixture.get<ThrottlerStorageService>(ThrottlerStorage);
  });

  afterAll(async () => {
    await queue.obliterate({ force: true });
    await cleanAllTables(dataSource);
    await app.close();
  });

  beforeEach(async () => {
    await queue.obliterate({ force: true });
    await cleanAllTables(dataSource);
    throttlerStorage.storage.clear();
  });

  async function login(email: string): Promise<string> {
    const mailService = app.get(MailService, { strict: false });
    let token = '';
    jest
      .spyOn(mailService, 'sendConfirmationEmail')
      .mockImplementationOnce((_email: string, _name: string, t: string) => {
        token = t;
        return Promise.resolve();
      });
    const server = app.getHttpServer();
    const credentials = { email, password: 'password123' };
    await request(server).post('/auth/register').send(credentials);
    await request(server).get('/auth/confirm-email').query({ token });
    const response = await request(server)
      .post('/auth/login')
      .send(credentials);
    return (response.body as { access_token: string }).access_token;
  }

  function api(token: string) {
    const bearer = `Bearer ${token}`;
    const server = app.getHttpServer();
    return {
      create: (body: object = upload) =>
        request(server).post('/videos').set('Authorization', bearer).send(body),
      parts: (id: string) =>
        request(server)
          .get(`/videos/${id}/upload/parts`)
          .set('Authorization', bearer),
      partUrls: (id: string, part_numbers: number[]) =>
        request(server)
          .post(`/videos/${id}/upload/part-urls`)
          .set('Authorization', bearer)
          .send({ part_numbers }),
      complete: (id: string, parts: object[]) =>
        request(server)
          .post(`/videos/${id}/upload/complete`)
          .set('Authorization', bearer)
          .send({ parts }),
      abort: (id: string) =>
        request(server)
          .delete(`/videos/${id}/upload`)
          .set('Authorization', bearer),
    };
  }

  async function putPart(url: string, partNumber: number) {
    const start = (partNumber - 1) * PART_SIZE;
    const response = await fetch(url, {
      method: 'PUT',
      body: new Uint8Array(content.subarray(start, start + PART_SIZE)),
    });
    expect(response.status).toBe(200);
    return { part_number: partNumber, etag: response.headers.get('etag')! };
  }

  async function createUpload(token: string): Promise<UploadBody> {
    const response = await api(token).create().expect(201);
    return response.body as UploadBody;
  }

  async function sendParts(created: UploadBody, count = 3) {
    return Promise.all(
      created.parts
        .slice(0, count)
        .map((part) => putPart(part.url, part.part_number)),
    );
  }

  const videos = () => dataSource.getRepository(Video);

  it('creates a draft and returns the part URLs', async () => {
    const token = await login('a@example.com');

    const created = await createUpload(token);

    expect(created.public_id).toHaveLength(11);
    expect(created).toMatchObject({
      status: 'draft',
      part_size: PART_SIZE,
      part_count: 3,
    });
    expect(created.parts).toHaveLength(3);
    expect(created.expires_at).toEqual(expect.any(String));
    expect(await videos().find()).toMatchObject([
      { title: 'aula', status: 'draft' },
    ]);

    await api(token).abort(created.public_id).expect(204);
    expect(await videos().count()).toBe(0);

    await api(token)
      .create({ content_type: 'video/mp4', size_bytes: 1 })
      .expect(400);
    expect(await videos().count()).toBe(0);
    await request(app.getHttpServer()).post('/videos').send(upload).expect(401);
  });

  it('rejects an unsupported format', async () => {
    const token = await login('a@example.com');

    const response = await api(token)
      .create({
        filename: 'aula.avi',
        content_type: 'video/x-msvideo',
        size_bytes: 10,
      })
      .expect(415);

    expect(response.body).toMatchObject({ error: 'UNSUPPORTED_VIDEO_FORMAT' });
    expect(await videos().count()).toBe(0);
  });

  it('rejects a file above 10 GiB', async () => {
    const token = await login('a@example.com');

    const response = await api(token)
      .create({ ...upload, size_bytes: 10737418241 })
      .expect(413);

    expect(response.body).toMatchObject({ error: 'VIDEO_TOO_LARGE' });
    expect(await videos().count()).toBe(0);
  });

  it('resumes an interrupted upload', async () => {
    const token = await login('a@example.com');
    const created = await createUpload(token);
    const first = await putPart(created.parts[0].url, 1);

    const listed = await api(token).parts(created.public_id).expect(200);
    expect((listed.body as UploadBody).parts).toEqual([
      { ...first, size_bytes: PART_SIZE },
    ]);

    const renewed = await api(token)
      .partUrls(created.public_id, [2, 3])
      .expect(200);
    const { parts } = renewed.body as UploadBody;
    expect(parts.map((part) => part.part_number)).toEqual([2, 3]);
    for (const part of parts) await putPart(part.url, part.part_number);
  });

  it('completes the upload and queues the processing', async () => {
    const token = await login('a@example.com');
    const created = await createUpload(token);
    const parts = await sendParts(created);

    const response = await api(token)
      .complete(created.public_id, parts)
      .expect(202);

    expect(response.body).toMatchObject({ status: 'processing' });
    const video = await videos().findOneByOrFail({
      public_id: created.public_id,
    });
    expect(video.upload_id).toBeNull();
    expect(
      await app
        .get(StorageService, { strict: false })
        .getObjectSize(video.original_key),
    ).toBe(FILE_SIZE);
    const jobs = await queue.getWaiting();
    expect(jobs.map((job) => [job.name, job.data])).toEqual([
      ['video.process', { videoId: video.id }],
    ]);

    const again = await api(token).parts(created.public_id).expect(409);
    expect(again.body).toMatchObject({ error: 'INVALID_UPLOAD_STATE' });
  });

  it('rejects an incomplete upload', async () => {
    const token = await login('a@example.com');
    const created = await createUpload(token);
    const parts = await sendParts(created, 2);

    const response = await api(token)
      .complete(created.public_id, [
        ...parts,
        { part_number: 3, etag: '"invented"' },
      ])
      .expect(409);

    expect(response.body).toMatchObject({ error: 'UPLOAD_INCOMPLETE' });
    expect(await videos().find()).toMatchObject([{ status: 'draft' }]);
    expect(await queue.getWaitingCount()).toBe(0);
  });

  it('creates one job for concurrent completions', async () => {
    const token = await login('a@example.com');
    const created = await createUpload(token);
    const parts = await sendParts(created);

    const responses = await Promise.all([
      api(token).complete(created.public_id, parts),
      api(token).complete(created.public_id, parts),
    ]);

    expect(responses.map((r) => r.status).sort()).toEqual([202, 409]);
    expect(await queue.getWaitingCount()).toBe(1);
  });

  it('hides the video from other users', async () => {
    const owner = await login('a@example.com');
    const other = await login('b@example.com');
    const created = await createUpload(owner);
    const id = created.public_id;
    const intruder = api(other);

    const responses = [
      await intruder.parts(id),
      await intruder.partUrls(id, [1]),
      await intruder.complete(id, [{ part_number: 1, etag: 'x' }]),
      await intruder.abort(id),
    ];

    for (const response of responses) {
      expect(response.status).toBe(404);
      expect(response.body).toMatchObject({ error: 'VIDEO_NOT_FOUND' });
    }
    expect(await videos().find()).toMatchObject([{ status: 'draft' }]);
  });

  it('does not throttle the video endpoints', async () => {
    const token = await login('a@example.com');

    for (let i = 0; i < 15; i++) {
      await api(token).create().expect(201);
    }
  });
});
