import request from 'supertest';
import { Category } from '../src/categories/entities/category.entity';
import { PLAYBACK_CONTENT, seedReadyVideo } from '../src/test/seed-ready-video';
import { seedVideo } from '../src/test/seed-video';
import {
  Video,
  VideoStatus,
  VideoVisibility,
} from '../src/videos/entities/video.entity';
import { bearer, createE2eContext, E2eContext } from './support/e2e-app';

describe('watch-video', () => {
  let context: E2eContext;
  let channelId: string;
  let token: string;

  const server = () => context.app.getHttpServer();
  const videos = () => context.dataSource.getRepository(Video);
  const published = (overrides: Partial<Video> = {}) =>
    seedVideo(context.dataSource, channelId, {
      published_at: new Date(),
      playback_key: 'videos/id/playback.mp4',
      ...overrides,
    });

  beforeAll(async () => {
    context = await createE2eContext();
  }, 60000);

  afterAll(async () => {
    await context.close();
  });

  beforeEach(async () => {
    await context.reset();
    const owner = await context.createUser('owner@example.com');
    channelId = owner.channel.id;
    token = owner.token;
  });

  it('returns a published video without a token', async () => {
    const category = await context.dataSource
      .getRepository(Category)
      .findOneByOrFail({ name: 'Jogos' });
    const video = await published({
      description: 'texto',
      category_id: category.id,
    });

    const response = await request(server())
      .get(`/watch/${video.public_id}`)
      .expect(200);

    const body = response.body as Record<string, unknown>;
    expect(Object.keys(body).sort()).toEqual([
      'category',
      'channel',
      'description',
      'duration_seconds',
      'height',
      'playback_expires_at',
      'playback_url',
      'public_id',
      'published_at',
      'thumbnail_url',
      'title',
      'views_count',
      'width',
    ]);
    expect(body).toMatchObject({
      public_id: video.public_id,
      description: 'texto',
      category: { id: category.id, name: 'Jogos' },
      views_count: 0,
    });
  });

  it('returns an unlisted video to who has the link', async () => {
    const video = await published({ visibility: VideoVisibility.UNLISTED });

    await request(server()).get(`/watch/${video.public_id}`).expect(200);
  });

  it('hides videos that are not watchable, even from the owner', async () => {
    const draft = await published({
      status: VideoStatus.DRAFT,
      published_at: null,
    });
    const unpublished = await published({ published_at: null });
    const processing = await published({ status: VideoStatus.PROCESSING });
    const ids = [
      draft.public_id,
      unpublished.public_id,
      processing.public_id,
      'unknownid00',
    ];

    for (const id of ids) {
      const response = await request(server()).get(`/watch/${id}`).expect(404);
      expect(response.body).toMatchObject({ error: 'VIDEO_NOT_FOUND' });
    }
    await request(server())
      .get(`/watch/${draft.public_id}`)
      .set('Authorization', bearer(token))
      .expect(404);
  });

  it('serves the playback URL with Range for six hours', async () => {
    const video = await seedReadyVideo(
      context.dataSource,
      context.storage,
      channelId,
    );
    await videos().update(video.id, { published_at: new Date() });

    const response = await request(server())
      .get(`/watch/${video.public_id}`)
      .expect(200);

    const body = response.body as {
      playback_url: string;
      playback_expires_at: string;
    };
    const hours =
      (Date.parse(body.playback_expires_at) - Date.now()) / 3_600_000;
    expect(hours).toBeGreaterThan(5.9);
    expect(hours).toBeLessThanOrEqual(6);
    const file = await fetch(body.playback_url, {
      headers: { Range: 'bytes=0-7' },
    });
    expect(file.status).toBe(206);
    await expect(file.text()).resolves.toBe(PLAYBACK_CONTENT.slice(0, 8));
  });

  it('is not rate limited', async () => {
    const video = await published();

    for (let call = 0; call < 12; call++) {
      await request(server()).get(`/watch/${video.public_id}`).expect(200);
    }
  });

  it('does not count a view when read', async () => {
    const video = await published();

    for (let call = 0; call < 2; call++) {
      const response = await request(server()).get(`/watch/${video.public_id}`);
      expect(response.body).toMatchObject({ views_count: 0 });
    }
    const stored = await videos().findOneByOrFail({ id: video.id });
    expect(stored.view_count).toBe(0);
  });
});
