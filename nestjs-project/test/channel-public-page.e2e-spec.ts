import request from 'supertest';
import { seedVideo } from '../src/test/seed-video';
import {
  Video,
  VideoStatus,
  VideoVisibility,
} from '../src/videos/entities/video.entity';
import { bearer, createE2eContext, type E2eContext } from './support/e2e-app';

describe('channel-public-page', () => {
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

  const get = (path: string) => request(context.app.getHttpServer()).get(path);

  async function ownerWithVideos() {
    const owner = await context.createUser('owner@example.com');
    const videos: [string, Partial<Video>][] = [
      ['public', { published_at: new Date() }],
      [
        'unlisted',
        { published_at: new Date(), visibility: VideoVisibility.UNLISTED },
      ],
      ['draft', { status: VideoStatus.DRAFT }],
      ['unpublished', {}],
      [
        'unfinished',
        { published_at: new Date(), status: VideoStatus.PROCESSING },
      ],
    ];
    for (const [title, overrides] of videos) {
      await seedVideo(context.dataSource, owner.channel.id, {
        title,
        ...overrides,
      });
    }
    return owner;
  }

  it('shows-channel', async () => {
    await ownerWithVideos();

    const response = await get('/channels/owner').expect(200);

    expect(response.body).toEqual({
      name: 'owner',
      nickname: 'owner',
      description: null,
    });
  });

  it('lists-only-public-videos', async () => {
    await ownerWithVideos();

    const response = await get('/channels/owner/videos').expect(200);

    expect(response.body).toMatchObject({ total: 1 });
    expect((response.body as { items: object[] }).items).toEqual([
      expect.objectContaining({ title: 'public' }),
    ]);
  });

  it('returns-not-found', async () => {
    for (const path of [
      '/channels/inexistente',
      '/channels/inexistente/videos',
    ]) {
      const response = await get(path).expect(404);
      expect(response.body).toMatchObject({ error: 'CHANNEL_NOT_FOUND' });
    }
  });

  it('follows-nickname-change', async () => {
    const { token } = await ownerWithVideos();

    await request(context.app.getHttpServer())
      .patch('/channels/me')
      .set('Authorization', bearer(token))
      .send({ nickname: 'novo_nome' })
      .expect(200);

    await get('/channels/novo_nome').expect(200);
    await get('/channels/owner').expect(404);
  });
});
