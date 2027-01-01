import request from 'supertest';
import { Category } from '../src/categories/entities/category.entity';
import { seedVideo } from '../src/test/seed-video';
import { Video, VideoStatus } from '../src/videos/entities/video.entity';
import { bearer, createE2eContext, type E2eContext } from './support/e2e-app';

interface Body {
  published_at: string | null;
  error?: string;
}

describe('video-publication', () => {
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

  async function setup() {
    const owner = await context.createUser('owner@example.com');
    const category = await context.dataSource
      .getRepository(Category)
      .findOneByOrFail({ name: 'Jogos' });
    const seed = (overrides: Partial<Video> = {}) =>
      seedVideo(context.dataSource, owner.channel.id, {
        category_id: category.id,
        ...overrides,
      });
    const call = (method: 'put' | 'delete', video: Video) =>
      request(context.app.getHttpServer())
        [method](`/videos/${video.public_id}/publication`)
        .set('Authorization', bearer(owner.token));
    return { seed, call };
  }

  it('publishes-ready-video', async () => {
    const { seed, call } = await setup();
    const video = await seed();

    const first = await call('put', video).expect(200);
    const { published_at } = first.body as Body;
    expect(published_at).toEqual(expect.any(String));

    const second = await call('put', video).expect(200);
    expect((second.body as Body).published_at).toBe(published_at);
  });

  it('refuses-unpublishable-video', async () => {
    const { seed, call } = await setup();
    const processing = await seed({ status: VideoStatus.PROCESSING });
    const uncategorized = await seed({ category_id: null });

    for (const video of [processing, uncategorized]) {
      const response = await call('put', video).expect(409);
      expect(response.body).toMatchObject({ error: 'VIDEO_NOT_PUBLISHABLE' });
    }
    const stored = await context.dataSource
      .getRepository(Video)
      .findOneByOrFail({ id: uncategorized.id });
    expect(stored.published_at).toBeNull();
  });

  it('unpublishes-video', async () => {
    const { seed, call } = await setup();
    const video = await seed({ published_at: new Date() });

    for (let attempt = 0; attempt < 2; attempt++) {
      const response = await call('delete', video).expect(200);
      expect((response.body as Body).published_at).toBeNull();
    }
  });
});
