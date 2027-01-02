import { ConfigType } from '@nestjs/config';
import type { Redis } from 'ioredis';
import request from 'supertest';
import queueConfig from '../src/config/queue.config';
import { seedVideo } from '../src/test/seed-video';
import { Video } from '../src/videos/entities/video.entity';
import { REDIS_CLIENT } from '../src/videos/redis.provider';
import { bearer, createE2eContext, E2eContext } from './support/e2e-app';

describe('watch-views', () => {
  let context: E2eContext;
  let channelId: string;
  let token: string;

  const server = () => context.app.getHttpServer();
  const published = (overrides: Partial<Video> = {}) =>
    seedVideo(context.dataSource, channelId, {
      published_at: new Date(),
      playback_key: 'videos/id/playback.mp4',
      ...overrides,
    });
  const view = (publicId: string, viewerId: string) =>
    request(server())
      .post(`/watch/${publicId}/views`)
      .set('X-Viewer-Id', viewerId);
  const viewCount = async (video: Video) =>
    (
      await context.dataSource
        .getRepository(Video)
        .findOneByOrFail({ id: video.id })
    ).view_count;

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

  it('counts a view', async () => {
    const video = await published();

    const response = await view(video.public_id, 'visitante-1').expect(204);

    expect(response.text).toBe('');
    expect(await viewCount(video)).toBe(1);
    const watch = await request(server()).get(`/watch/${video.public_id}`);
    expect(watch.body).toMatchObject({ views_count: 1 });
  });

  it('ignores a repeated view for one hour', async () => {
    const video = await published();

    await view(video.public_id, 'visitante-1').expect(204);
    await view(video.public_id, 'visitante-1').expect(204);

    expect(await viewCount(video)).toBe(1);
    const redis = context.app.get<Redis>(REDIS_CLIENT, { strict: false });
    const { prefix } = context.app.get<ConfigType<typeof queueConfig>>(
      queueConfig.KEY,
      { strict: false },
    );
    const ttl = await redis.ttl(
      `${prefix}:view:${video.public_id}:visitante-1`,
    );
    expect(ttl).toBeGreaterThan(0);
    expect(ttl).toBeLessThanOrEqual(3600);
  });

  it('counts another viewer', async () => {
    const video = await published();

    await view(video.public_id, 'visitante-1').expect(204);
    await view(video.public_id, 'visitante-2').expect(204);

    expect(await viewCount(video)).toBe(2);
  });

  it('rejects a missing or invalid viewer identifier', async () => {
    const video = await published();
    const calls = [
      () => request(server()).post(`/watch/${video.public_id}/views`),
      () => view(video.public_id, 'a'.repeat(65)),
      () => view(video.public_id, 'a:b'),
    ];

    for (const call of calls) {
      const response = await call().expect(400);
      expect(response.body).toMatchObject({ error: 'VALIDATION_ERROR' });
    }
    expect(await viewCount(video)).toBe(0);
  });

  it('hides videos that are not watchable', async () => {
    const video = await published({ published_at: null });

    const response = await view(video.public_id, 'visitante-1').expect(404);

    expect(response.body).toMatchObject({ error: 'VIDEO_NOT_FOUND' });
    expect(await viewCount(video)).toBe(0);
  });

  it('shows the total in the channel dashboard', async () => {
    const video = await published();
    await view(video.public_id, 'visitante-1').expect(204);
    await view(video.public_id, 'visitante-2').expect(204);

    const response = await request(server())
      .get('/channels/me/videos')
      .set('Authorization', bearer(token))
      .expect(200);

    expect(response.body).toMatchObject({
      items: [{ public_id: video.public_id, views_count: 2 }],
    });
  });
});
