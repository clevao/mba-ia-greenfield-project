import request from 'supertest';
import { Category } from '../src/categories/entities/category.entity';
import { seedVideo } from '../src/test/seed-video';
import { Video } from '../src/videos/entities/video.entity';
import { bearer, createE2eContext, type E2eContext } from './support/e2e-app';

const UNKNOWN_ID = '3f2b1c9e-5d4a-4f6b-9a2e-1c7d8e9f0a1b';

describe('video-edit', () => {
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

  async function ownerWithVideo(overrides: Partial<Video> = {}) {
    const owner = await context.createUser('owner@example.com');
    const video = await seedVideo(
      context.dataSource,
      owner.channel.id,
      overrides,
    );
    const category = await context.dataSource
      .getRepository(Category)
      .findOneByOrFail({ name: 'Jogos' });
    return { ...owner, video, category };
  }

  const patch = (publicId: string, token: string, body: object) =>
    request(context.app.getHttpServer())
      .patch(`/videos/${publicId}`)
      .set('Authorization', bearer(token))
      .send(body);

  const reload = (id: string) =>
    context.dataSource.getRepository(Video).findOneByOrFail({ id });

  it('updates-video-information', async () => {
    const { token, video, category } = await ownerWithVideo();
    const changes = {
      title: 'novo título',
      description: 'descrição',
      visibility: 'unlisted',
    };
    const expected = {
      ...changes,
      category: { id: category.id, name: 'Jogos' },
    };

    const updated = await patch(video.public_id, token, {
      ...changes,
      category_id: category.id,
    }).expect(200);
    expect(updated.body).toMatchObject(expected);

    const read = await request(context.app.getHttpServer())
      .get(`/videos/${video.public_id}`)
      .set('Authorization', bearer(token))
      .expect(200);
    expect(read.body).toMatchObject(expected);

    const renamed = await patch(video.public_id, token, {
      title: 'outro',
    }).expect(200);
    expect(renamed.body).toMatchObject({ ...expected, title: 'outro' });
  });

  it('rejects-invalid-payload', async () => {
    const { token, video } = await ownerWithVideo();

    for (const body of [{ title: '' }, { title: null }, { status: 'draft' }]) {
      const response = await patch(video.public_id, token, body).expect(400);
      expect(response.body).toMatchObject({ error: 'VALIDATION_ERROR' });
    }
    expect(await reload(video.id)).toMatchObject({
      title: 'minha aula',
      status: 'ready',
    });
  });

  it('rejects-unknown-category', async () => {
    const { token, video } = await ownerWithVideo();

    const response = await patch(video.public_id, token, {
      category_id: UNKNOWN_ID,
    }).expect(400);

    expect(response.body).toMatchObject({ error: 'CATEGORY_NOT_FOUND' });
  });

  it('hides-video-of-another-channel', async () => {
    const { video } = await ownerWithVideo();
    const other = await context.createUser('other@example.com');

    const response = await patch(video.public_id, other.token, {
      title: 'invadido',
    }).expect(404);

    expect(response.body).toMatchObject({ error: 'VIDEO_NOT_FOUND' });
    expect((await reload(video.id)).title).toBe('minha aula');
  });

  it('keeps-category-of-published-video', async () => {
    const { token, video } = await ownerWithVideo({
      published_at: new Date(),
    });

    const response = await patch(video.public_id, token, {
      category_id: null,
    }).expect(409);

    expect(response.body).toMatchObject({ error: 'VIDEO_NOT_PUBLISHABLE' });
  });
});
