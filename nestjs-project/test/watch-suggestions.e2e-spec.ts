import { readFileSync } from 'fs';
import { join } from 'path';
import request from 'supertest';
import { Category } from '../src/categories/entities/category.entity';
import { seedVideo } from '../src/test/seed-video';
import {
  Video,
  VideoStatus,
  VideoVisibility,
} from '../src/videos/entities/video.entity';
import { createE2eContext, E2eContext } from './support/e2e-app';

describe('watch-suggestions', () => {
  let context: E2eContext;
  let channelId: string;
  let categoryId: string;

  const day = (n: number) => new Date(Date.UTC(2026, 0, n));
  const server = () => context.app.getHttpServer();
  const categoryNamed = async (name: string) =>
    (await context.dataSource.getRepository(Category).findOneByOrFail({ name }))
      .id;
  const published = (overrides: Partial<Video> = {}) =>
    seedVideo(context.dataSource, channelId, {
      category_id: categoryId,
      published_at: day(1),
      ...overrides,
    });
  const suggestions = async (video: Video) => {
    const response = await request(server())
      .get(`/watch/${video.public_id}/suggestions`)
      .expect(200);
    return (response.body as { items: Record<string, unknown>[] }).items;
  };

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
    categoryId = await categoryNamed('Jogos');
  });

  it('lists the newest twelve of the category', async () => {
    const current = await published({ published_at: day(28) });
    for (let n = 1; n <= 14; n++) {
      await published({ published_at: day(n) });
    }

    const items = await suggestions(current);

    expect(items.map((item) => item.published_at)).toEqual(
      Array.from({ length: 12 }, (_, i) => day(14 - i).toISOString()),
    );
    expect(Object.keys(items[0]).sort()).toEqual([
      'channel',
      'duration_seconds',
      'public_id',
      'published_at',
      'thumbnail_url',
      'title',
      'views_count',
    ]);
  });

  it('excludes videos that are not eligible', async () => {
    const current = await published();
    const eligible = await published();
    await published({ visibility: VideoVisibility.UNLISTED });
    await published({ status: VideoStatus.DRAFT, published_at: null });
    await published({ published_at: null });
    await published({ status: VideoStatus.PROCESSING });
    await published({ category_id: await categoryNamed('Outros') });

    const items = await suggestions(current);

    expect(items.map((item) => item.public_id)).toEqual([eligible.public_id]);
  });

  it('returns an empty list without other videos', async () => {
    const current = await published();

    await expect(suggestions(current)).resolves.toEqual([]);
  });

  it('hides a current video that is not watchable', async () => {
    const current = await published({ published_at: null });

    const response = await request(server())
      .get(`/watch/${current.public_id}/suggestions`)
      .expect(404);

    expect(response.body).toMatchObject({ error: 'VIDEO_NOT_FOUND' });
  });

  it('is listed in the OpenAPI document with the other watch routes', () => {
    const document = JSON.parse(
      readFileSync(join(__dirname, '..', 'openapi.json'), 'utf8'),
    ) as { paths: Record<string, unknown> };

    expect(Object.keys(document.paths)).toEqual(
      expect.arrayContaining([
        '/watch/{publicId}',
        '/watch/{publicId}/download',
        '/watch/{publicId}/views',
        '/watch/{publicId}/suggestions',
      ]),
    );
  });
});
