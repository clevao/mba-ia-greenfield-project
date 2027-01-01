import request from 'supertest';
import { seedVideo } from '../src/test/seed-video';
import { Video, VideoStatus } from '../src/videos/entities/video.entity';
import { bearer, createE2eContext, type E2eContext } from './support/e2e-app';

/** A 1x1 PNG. */
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
);
const JPEG = Buffer.from([
  0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0x01,
  0x00, 0x00, 0x01, 0x00, 0x01, 0x00, 0x00, 0xff, 0xd9,
]);

interface Body {
  thumbnail_url: string;
  error?: string;
}

describe('video-thumbnail', () => {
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

  async function setup(overrides: Partial<Video> = {}) {
    const owner = await context.createUser('owner@example.com');
    const video = await seedVideo(
      context.dataSource,
      owner.channel.id,
      overrides,
    );
    const send = (file?: Buffer) => {
      const call = request(context.app.getHttpServer())
        .put(`/videos/${video.public_id}/thumbnail`)
        .set('Authorization', bearer(owner.token));
      return file
        ? call.attach('file', file, {
            filename: 'thumb.png',
            contentType: 'image/png',
          })
        : call;
    };
    const read = () =>
      request(context.app.getHttpServer())
        .get(`/videos/${video.public_id}`)
        .set('Authorization', bearer(owner.token));
    return { video, send, read };
  }

  const download = async (body: Body) =>
    Buffer.from(await (await fetch(body.thumbnail_url)).arrayBuffer());

  it('replaces-thumbnail', async () => {
    const { video, send } = await setup();

    const first = await send(PNG).expect(200);
    expect(await download(first.body as Body)).toEqual(PNG);
    const stored = await context.dataSource
      .getRepository(Video)
      .findOneByOrFail({ id: video.id });

    const second = await send(JPEG).expect(200);
    expect(await download(second.body as Body)).toEqual(JPEG);
    expect(
      await context.storage.getObjectSize(stored.custom_thumbnail_key!),
    ).toBeNull();
  });

  it('rejects-invalid-files', async () => {
    const { send } = await setup();

    for (const file of [Buffer.from('plain text, not an image'), undefined]) {
      const response = await send(file).expect(400);
      expect(response.body).toMatchObject({ error: 'VALIDATION_ERROR' });
    }
  });

  it('rejects-large-file', async () => {
    const { send } = await setup();
    const large = Buffer.alloc(2 * 1024 * 1024 + 1);
    PNG.copy(large);

    const response = await send(large).expect(413);

    expect(response.body).toMatchObject({ error: 'THUMBNAIL_TOO_LARGE' });
  });

  it('survives-processing', async () => {
    const { video, send, read } = await setup({
      status: VideoStatus.PROCESSING,
    });
    await send(PNG).expect(200);

    await context.dataSource.getRepository(Video).update(video.id, {
      status: VideoStatus.READY,
      thumbnail_key: `videos/${video.id}/thumbnail.jpg`,
    });

    const response = await read().expect(200);
    expect(await download(response.body as Body)).toEqual(PNG);
  });
});
