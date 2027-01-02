import type { TestingModule } from '@nestjs/testing';
import { DataSource } from 'typeorm';
import { cleanAllTables } from '../test/create-test-data-source';
import { seedVideo } from '../test/seed-video';
import {
  createOwner,
  createVideosTestModule,
} from '../test/videos-test-module';
import { ChannelVideosService } from './channel-videos.service';
import { Video, VideoStatus, VideoVisibility } from './entities/video.entity';

describe('ChannelVideosService (integration)', () => {
  let module: TestingModule;
  let service: ChannelVideosService;
  let dataSource: DataSource;

  const day = (n: number) => new Date(Date.UTC(2026, 0, n));

  beforeAll(async () => {
    module = await createVideosTestModule();
    service = module.get(ChannelVideosService);
    dataSource = module.get(DataSource);
  });

  afterAll(async () => {
    await cleanAllTables(dataSource);
    await module.close();
  });

  beforeEach(async () => {
    await cleanAllTables(dataSource);
  });

  describe('listOwn', () => {
    it('reports the counted views', async () => {
      const owner = await createOwner(dataSource, 'owner');
      await seedVideo(dataSource, owner.channelId, { view_count: 3 });

      const page = await service.listOwn(owner.userId, { page: 1, limit: 2 });

      expect(page.items[0].views_count).toBe(3);
    });

    it('pages the videos of the own channel, newest first', async () => {
      const owner = await createOwner(dataSource, 'owner');
      const other = await createOwner(dataSource, 'other');
      const statuses = [
        VideoStatus.READY,
        VideoStatus.DRAFT,
        VideoStatus.FAILED,
      ];
      for (const [index, status] of statuses.entries()) {
        await seedVideo(dataSource, owner.channelId, {
          title: status,
          status,
          created_at: day(index + 1),
        });
      }
      await seedVideo(dataSource, other.channelId);

      const first = await service.listOwn(owner.userId, { page: 1, limit: 2 });
      const second = await service.listOwn(owner.userId, { page: 2, limit: 2 });

      expect(first).toMatchObject({ page: 1, limit: 2, total: 3 });
      expect(first.items.map((item) => item.title)).toEqual([
        'failed',
        'draft',
      ]);
      expect(second.items.map((item) => item.title)).toEqual(['ready']);
      expect(second.items[0]).toMatchObject({
        thumbnail_url: null,
        views_count: 0,
        likes_count: 0,
        comments_count: 0,
      });
    });

    it('returns description and duration from the database, null included', async () => {
      const owner = await createOwner(dataSource, 'owner');
      await seedVideo(dataSource, owner.channelId, {
        description: 'About it',
        duration_seconds: 125,
        created_at: day(2),
      });
      await seedVideo(dataSource, owner.channelId, {
        description: null,
        duration_seconds: null,
        created_at: day(1),
      });

      const { items } = await service.listOwn(owner.userId, {
        page: 1,
        limit: 20,
      });

      expect(items).toMatchObject([
        { description: 'About it', duration_seconds: 125 },
        { description: null, duration_seconds: null },
      ]);
    });
  });

  describe('listPublic', () => {
    it('hides drafts, unlisted, unpublished and unfinished videos', async () => {
      const owner = await createOwner(dataSource, 'owner');
      const seed = (title: string, overrides: Partial<Video>) =>
        seedVideo(dataSource, owner.channelId, { title, ...overrides });
      await seed('older', { published_at: day(1) });
      await seed('newer', { published_at: day(2) });
      await seed('unlisted', {
        published_at: day(3),
        visibility: VideoVisibility.UNLISTED,
      });
      await seed('unpublished', {});
      await seed('draft', { status: VideoStatus.DRAFT });
      await seed('processing', {
        published_at: day(4),
        status: VideoStatus.PROCESSING,
      });

      const result = await service.listPublic('owner', { page: 1, limit: 20 });

      expect(result.total).toBe(2);
      expect(result.items.map((item) => item.title)).toEqual([
        'newer',
        'older',
      ]);
    });
  });
});
