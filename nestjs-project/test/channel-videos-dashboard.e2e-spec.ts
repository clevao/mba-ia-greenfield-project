import request from 'supertest';
import { seedVideo } from '../src/test/seed-video';
import { VideoStatus } from '../src/videos/entities/video.entity';
import { bearer, createE2eContext, type E2eContext } from './support/e2e-app';

interface Page {
  items: Record<string, unknown>[];
  page: number;
  limit: number;
  total: number;
}

describe('channel-videos-dashboard', () => {
  let context: E2eContext;

  beforeAll(async () => {
    context = await createE2eContext();
  });

  afterAll(async () => {
    await context.close();
  });

  beforeEach(async () => {
    await context.reset();
  });

  const list = (query: string, token?: string) => {
    const call = request(context.app.getHttpServer()).get(
      `/channels/me/videos${query}`,
    );
    return token ? call.set('Authorization', bearer(token)) : call;
  };

  it('lists-own-videos', async () => {
    const owner = await context.createUser('owner@example.com');
    const other = await context.createUser('other@example.com');
    const videos = [
      { title: 'published', published_at: new Date() },
      { title: 'draft', status: VideoStatus.DRAFT },
      { title: 'failed', status: VideoStatus.FAILED },
    ];
    for (const [index, video] of videos.entries()) {
      await seedVideo(context.dataSource, owner.channel.id, {
        ...video,
        created_at: new Date(Date.UTC(2026, 0, index + 1)),
      });
    }
    await seedVideo(context.dataSource, other.channel.id);

    const response = await list('', owner.token).expect(200);
    const page = response.body as Page;
    expect(page).toMatchObject({ page: 1, limit: 20, total: 3 });
    expect(page.items.map((item) => item.title)).toEqual([
      'failed',
      'draft',
      'published',
    ]);
    for (const item of page.items) {
      expect(item).toMatchObject({
        views_count: 0,
        likes_count: 0,
        comments_count: 0,
      });
      expect(item).toHaveProperty('description');
      expect(item).toHaveProperty('duration_seconds');
    }

    const second = await list('?page=2&limit=2', owner.token).expect(200);
    expect(second.body).toMatchObject({ page: 2, limit: 2, total: 3 });
    expect((second.body as Page).items.map((item) => item.title)).toEqual([
      'published',
    ]);
  });

  it('rejects-invalid-pagination', async () => {
    const owner = await context.createUser('owner@example.com');

    for (const query of ['?limit=51', '?page=0']) {
      const response = await list(query, owner.token).expect(400);
      expect(response.body).toMatchObject({ error: 'VALIDATION_ERROR' });
    }
  });

  it('requires-authentication', async () => {
    await list('').expect(401);
  });
});
