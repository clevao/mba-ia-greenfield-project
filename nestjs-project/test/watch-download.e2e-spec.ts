import request from 'supertest';
import { ORIGINAL_CONTENT, seedReadyVideo } from '../src/test/seed-ready-video';
import { seedVideo } from '../src/test/seed-video';
import {
  Video,
  VideoStatus,
  VideoVisibility,
} from '../src/videos/entities/video.entity';
import { createE2eContext, E2eContext } from './support/e2e-app';

describe('watch-download', () => {
  let context: E2eContext;
  let channelId: string;

  const server = () => context.app.getHttpServer();
  const videos = () => context.dataSource.getRepository(Video);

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
  });

  const readyVideo = async (overrides: Partial<Video> = {}) => {
    const video = await seedReadyVideo(
      context.dataSource,
      context.storage,
      channelId,
    );
    await videos().update(video.id, {
      published_at: new Date(),
      ...overrides,
    });
    return video;
  };

  const download = async (publicId: string) => {
    const response = await request(server())
      .get(`/watch/${publicId}/download`)
      .expect(200);
    return response.body as { url: string; expires_at: string };
  };

  it.each([VideoVisibility.PUBLIC, VideoVisibility.UNLISTED])(
    'returns a download URL of a %s video for one hour',
    async (visibility) => {
      const video = await readyVideo({ visibility });

      const body = await download(video.public_id);

      expect(body.url).toEqual(expect.any(String));
      const hours = (Date.parse(body.expires_at) - Date.now()) / 3_600_000;
      expect(hours).toBeGreaterThan(0.9);
      expect(hours).toBeLessThanOrEqual(1);
    },
  );

  it('downloads the original as an attachment', async () => {
    const video = await readyVideo({
      original_filename: 'pasta/minha aula.mp4',
    });

    const { url } = await download(video.public_id);

    const file = await fetch(url);
    const disposition = file.headers.get('content-disposition');
    expect(disposition).toContain('attachment');
    expect(disposition).not.toContain('/');
    await expect(file.text()).resolves.toBe(ORIGINAL_CONTENT);
  });

  it('hides videos that are not watchable', async () => {
    const hidden: Partial<Video>[] = [
      { status: VideoStatus.DRAFT },
      {},
      { status: VideoStatus.PROCESSING, published_at: new Date() },
    ];

    for (const overrides of hidden) {
      const video = await seedVideo(context.dataSource, channelId, overrides);
      const response = await request(server())
        .get(`/watch/${video.public_id}/download`)
        .expect(404);
      expect(response.body).toMatchObject({ error: 'VIDEO_NOT_FOUND' });
    }
  });
});
