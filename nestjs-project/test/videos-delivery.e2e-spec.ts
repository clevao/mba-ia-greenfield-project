import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { ThrottlerStorage, ThrottlerStorageService } from '@nestjs/throttler';
import request from 'supertest';
import { App } from 'supertest/types';
import { DataSource } from 'typeorm';
import { AppModule } from '../src/app.module';
import { Channel } from '../src/channels/entities/channel.entity';
import { DomainExceptionFilter } from '../src/common/filters/domain-exception.filter';
import { ValidationExceptionFilter } from '../src/common/filters/validation-exception.filter';
import { MailService } from '../src/mail/mail.service';
import { StorageService } from '../src/storage/storage.service';
import { cleanAllTables } from '../src/test/create-test-data-source';
import {
  ORIGINAL_CONTENT,
  PLAYBACK_CONTENT,
  seedReadyVideo,
  THUMBNAIL_CONTENT,
} from '../src/test/seed-ready-video';
import { User } from '../src/users/entities/user.entity';
import { Video, VideoStatus } from '../src/videos/entities/video.entity';

interface Body {
  url: string;
  expires_at: string;
  thumbnail_url: string;
  error: string;
}

describe('Videos delivery (e2e)', () => {
  let app: INestApplication<App>;
  let dataSource: DataSource;
  let storage: StorageService;
  let throttlerStorage: ThrottlerStorageService;

  beforeAll(async () => {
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
    storage = moduleFixture.get(StorageService, { strict: false });
    throttlerStorage =
      moduleFixture.get<ThrottlerStorageService>(ThrottlerStorage);
  });

  afterAll(async () => {
    await cleanAllTables(dataSource);
    await app.close();
  });

  beforeEach(async () => {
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

  async function ownerWithReadyVideo() {
    const token = await login('owner@example.com');
    const user = await dataSource
      .getRepository(User)
      .findOneByOrFail({ email: 'owner@example.com' });
    const channel = await dataSource
      .getRepository(Channel)
      .findOneByOrFail({ user_id: user.id });
    const video = await seedReadyVideo(dataSource, storage, channel.id);
    return { token, video };
  }

  const get = (path: string, token?: string) => {
    const call = request(app.getHttpServer()).get(path);
    return token ? call.set('Authorization', `Bearer ${token}`) : call;
  };

  const setStatus = (video: Video, status: VideoStatus) =>
    dataSource.getRepository(Video).update(video.id, {
      status,
      duration_seconds: null,
      width: null,
      height: null,
      video_codec: null,
      audio_codec: null,
      thumbnail_key: null,
    });

  it('returns the status and metadata', async () => {
    const { token, video } = await ownerWithReadyVideo();

    const response = await get(`/videos/${video.public_id}`, token).expect(200);

    expect(response.body).toMatchObject({
      title: 'minha aula',
      status: 'ready',
      duration_seconds: 2.5,
      width: 320,
      height: 240,
      video_codec: 'h264',
      audio_codec: 'aac',
    });
    const thumbnail = await fetch((response.body as Body).thumbnail_url);
    expect(await thumbnail.text()).toBe(THUMBNAIL_CONTENT);
    expect(response.body).not.toHaveProperty('upload_id');
    expect(Object.keys(response.body as object).join()).not.toMatch(/_key/);

    await setStatus(video, VideoStatus.DRAFT);
    const draft = await get(`/videos/${video.public_id}`, token).expect(200);
    expect(draft.body).toMatchObject({
      status: 'draft',
      duration_seconds: null,
      width: null,
      height: null,
      thumbnail_url: null,
    });
  });

  it('streams with Range requests', async () => {
    const { token, video } = await ownerWithReadyVideo();

    const response = await get(
      `/videos/${video.public_id}/stream`,
      token,
    ).expect(200);
    const { url, expires_at } = response.body as Body;
    expect(expires_at).toEqual(expect.any(String));

    const partial = await fetch(url, { headers: { Range: 'bytes=0-99' } });
    expect(partial.status).toBe(206);
    expect(await partial.text()).toBe(PLAYBACK_CONTENT.slice(0, 100));
  });

  it('downloads the original as an attachment', async () => {
    const { token, video } = await ownerWithReadyVideo();

    const response = await get(
      `/videos/${video.public_id}/download`,
      token,
    ).expect(200);
    const { url, expires_at } = response.body as Body;
    expect(expires_at).toEqual(expect.any(String));

    const file = await fetch(url);
    expect(file.headers.get('content-disposition')).toContain(
      'attachment; filename="minha aula.mp4"',
    );
    expect(await file.text()).toBe(ORIGINAL_CONTENT);
  });

  it('rejects delivery before the video is ready', async () => {
    const { token, video } = await ownerWithReadyVideo();

    for (const status of [
      VideoStatus.DRAFT,
      VideoStatus.PROCESSING,
      VideoStatus.FAILED,
    ]) {
      await setStatus(video, status);
      for (const action of ['stream', 'download']) {
        const response = await get(
          `/videos/${video.public_id}/${action}`,
          token,
        ).expect(409);
        expect(response.body).toMatchObject({ error: 'VIDEO_NOT_READY' });
      }
    }
  });

  it('requires authentication', async () => {
    const { video } = await ownerWithReadyVideo();

    await get(`/videos/${video.public_id}`).expect(401);
    await get(`/videos/${video.public_id}/stream`).expect(401);
    await get(`/videos/${video.public_id}/download`).expect(401);
  });

  it('hides the video from other users', async () => {
    const { token, video } = await ownerWithReadyVideo();
    const other = await login('other@example.com');

    for (const path of ['', '/stream', '/download']) {
      const response = await get(
        `/videos/${video.public_id}${path}`,
        other,
      ).expect(404);
      expect(response.body).toMatchObject({ error: 'VIDEO_NOT_FOUND' });
    }
    const unknown = await get('/videos/unknown1234', token).expect(404);
    expect(unknown.body).toMatchObject({ error: 'VIDEO_NOT_FOUND' });
  });
});
