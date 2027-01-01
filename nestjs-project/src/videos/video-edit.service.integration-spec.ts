import type { TestingModule } from '@nestjs/testing';
import { DataSource } from 'typeorm';
import { StorageService } from '../storage/storage.service';
import { CategoriesService } from '../categories/categories.service';
import { Category } from '../categories/entities/category.entity';
import { cleanAllTables } from '../test/create-test-data-source';
import { seedCategories } from '../test/seed-categories';
import { seedVideo } from '../test/seed-video';
import {
  createOwner,
  createVideosTestModule,
} from '../test/videos-test-module';
import { Video, VideoStatus } from './entities/video.entity';
import { VideoEditService } from './video-edit.service';

describe('VideoEditService (integration)', () => {
  let module: TestingModule;
  let service: VideoEditService;
  let dataSource: DataSource;
  let category: Category;

  const reload = (id: string) =>
    dataSource.getRepository(Video).findOneByOrFail({ id });

  beforeAll(async () => {
    module = await createVideosTestModule();
    service = module.get(VideoEditService);
    dataSource = module.get(DataSource);
    await seedCategories(dataSource);
    category = await dataSource
      .getRepository(Category)
      .findOneByOrFail({ name: 'Jogos' });
  });

  afterAll(async () => {
    await cleanAllTables(dataSource);
    await module.close();
  });

  beforeEach(async () => {
    await cleanAllTables(dataSource);
  });

  describe('update', () => {
    it('keeps what the worker wrote while the edit was running', async () => {
      const owner = await createOwner(dataSource, 'owner');
      const video = await seedVideo(dataSource, owner.channelId, {
        status: VideoStatus.PROCESSING,
      });
      jest
        .spyOn(module.get(CategoriesService, { strict: false }), 'exists')
        .mockImplementationOnce(async () => {
          await dataSource.getRepository(Video).update(video.id, {
            status: VideoStatus.READY,
            thumbnail_key: 'generated.jpg',
          });
          return true;
        });

      const result = await service.update(owner.userId, video.public_id, {
        title: 'new title',
        category_id: category.id,
      });

      expect(result).toMatchObject({
        title: 'new title',
        category: { id: category.id, name: 'Jogos' },
        status: 'ready',
      });
      expect(await reload(video.id)).toMatchObject({
        status: VideoStatus.READY,
        thumbnail_key: 'generated.jpg',
      });
    });
  });

  describe('publish', () => {
    it('keeps the publication date when repeated, until unpublished', async () => {
      const owner = await createOwner(dataSource, 'owner');
      const video = await seedVideo(dataSource, owner.channelId, {
        category_id: category.id,
      });

      const first = await service.publish(owner.userId, video.public_id);
      const second = await service.publish(owner.userId, video.public_id);

      expect(first.published_at).not.toBeNull();
      expect(second.published_at).toBe(first.published_at);

      const unpublished = await service.unpublish(
        owner.userId,
        video.public_id,
      );
      expect(unpublished.published_at).toBeNull();
      expect((await reload(video.id)).published_at).toBeNull();
    });
  });

  describe('setThumbnail', () => {
    it('stores the new image and removes the previous one', async () => {
      const storage = module.get(StorageService, { strict: false });
      const owner = await createOwner(dataSource, 'owner');
      const video = await seedVideo(dataSource, owner.channelId);
      const png = Buffer.from([0x89, 0x50, 0x4e, 0x47]);
      const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00]);

      await service.setThumbnail(owner.userId, video.public_id, png);
      const first = (await reload(video.id)).custom_thumbnail_key!;
      await service.setThumbnail(owner.userId, video.public_id, jpeg);
      const second = (await reload(video.id)).custom_thumbnail_key!;

      expect(first).toMatch(/\.png$/);
      expect(second).toMatch(/\.jpg$/);
      expect(await storage.getObjectSize(first)).toBeNull();
      expect(await storage.getObjectSize(second)).toBe(jpeg.length);
    });
  });
});
