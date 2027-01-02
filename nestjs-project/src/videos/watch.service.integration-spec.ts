import type { TestingModule } from '@nestjs/testing';
import { DataSource } from 'typeorm';
import { VideoNotFoundException } from '../common/exceptions/domain.exception';
import { Category } from '../categories/entities/category.entity';
import { cleanAllTables } from '../test/create-test-data-source';
import { seedCategories } from '../test/seed-categories';
import { seedVideo } from '../test/seed-video';
import {
  createOwner,
  createVideosTestModule,
} from '../test/videos-test-module';
import { Video, VideoStatus, VideoVisibility } from './entities/video.entity';
import { WatchService } from './watch.service';

describe('WatchService (integration)', () => {
  let module: TestingModule;
  let service: WatchService;
  let dataSource: DataSource;
  let channelId: string;

  const day = (n: number) => new Date(Date.UTC(2026, 0, n));

  const seed = (overrides: Partial<Video> = {}) =>
    seedVideo(dataSource, channelId, {
      published_at: day(1),
      playback_key: 'videos/id/playback.mp4',
      ...overrides,
    });

  beforeAll(async () => {
    module = await createVideosTestModule();
    service = module.get(WatchService);
    dataSource = module.get(DataSource);
    await seedCategories(dataSource);
  });

  afterAll(async () => {
    await cleanAllTables(dataSource);
    await module.close();
  });

  beforeEach(async () => {
    await cleanAllTables(dataSource);
    ({ channelId } = await createOwner(dataSource, 'owner'));
  });

  describe('getVideo', () => {
    it.each([VideoVisibility.PUBLIC, VideoVisibility.UNLISTED])(
      'returns a published %s video',
      async (visibility) => {
        const video = await seed({ visibility });

        await expect(service.getVideo(video.public_id)).resolves.toMatchObject({
          public_id: video.public_id,
          channel: { name: 'owner', nickname: 'owner' },
        });
      },
    );

    it.each([
      ['unpublished', { published_at: null }],
      ['processing', { status: VideoStatus.PROCESSING }],
      ['draft', { status: VideoStatus.DRAFT, published_at: null }],
    ])('hides a %s video', async (_label, overrides) => {
      const video = await seed(overrides);

      await expect(service.getVideo(video.public_id)).rejects.toThrow(
        VideoNotFoundException,
      );
    });
  });

  describe('getSuggestions', () => {
    const categoryId = async (name: string) =>
      (await dataSource.getRepository(Category).findOneByOrFail({ name })).id;

    it('lists only public videos of the category, newest first, up to 12', async () => {
      const category_id = await categoryId('Jogos');
      const current = await seed({ category_id, published_at: day(28) });
      for (let n = 1; n <= 14; n++) {
        await seed({
          category_id,
          published_at: day(n),
          title: `video ${n}`,
          view_count: n,
        });
      }
      const newest = { category_id, published_at: day(27) };
      await seed({ ...newest, visibility: VideoVisibility.UNLISTED });
      await seed({ ...newest, status: VideoStatus.PROCESSING });
      await seed({ category_id, published_at: null });
      await seed({ ...newest, category_id: await categoryId('Outros') });

      const { items } = await service.getSuggestions(current.public_id);

      expect(items.map((item) => item.title)).toEqual(
        Array.from({ length: 12 }, (_, i) => `video ${14 - i}`),
      );
      expect(items[0]).toMatchObject({
        views_count: 14,
        channel: { name: 'owner', nickname: 'owner' },
      });
    });

    it('returns an empty list for a video without a category', async () => {
      const current = await seed();
      await seed();

      await expect(service.getSuggestions(current.public_id)).resolves.toEqual({
        items: [],
      });
    });
  });
});
