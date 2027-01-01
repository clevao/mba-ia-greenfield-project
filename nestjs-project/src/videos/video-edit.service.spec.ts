import type { Repository } from 'typeorm';
import type { CategoriesService } from '../categories/categories.service';
import type { ChannelsService } from '../channels/channels.service';
import {
  CategoryNotFoundException,
  VideoNotPublishableException,
} from '../common/exceptions/domain.exception';
import type { StorageService } from '../storage/storage.service';
import { Video, VideoStatus, VideoVisibility } from './entities/video.entity';
import { VideoEditService } from './video-edit.service';

const CATEGORY_ID = '3f2b1c9e-5d4a-4f6b-9a2e-1c7d8e9f0a1b';

describe('VideoEditService', () => {
  let videos: Record<'findOneBy' | 'findOneOrFail' | 'update', jest.Mock>;
  let categories: { exists: jest.Mock };
  let service: VideoEditService;

  const video = (overrides: Partial<Video> = {}) =>
    Object.assign(new Video(), {
      id: 'video-id',
      public_id: 'abcdefghij1',
      title: 'title',
      description: null,
      category: null,
      visibility: VideoVisibility.PUBLIC,
      status: VideoStatus.READY,
      published_at: null,
      custom_thumbnail_key: null,
      thumbnail_key: null,
      created_at: new Date(),
      ...overrides,
    });

  beforeEach(() => {
    videos = {
      findOneBy: jest.fn().mockResolvedValue(video()),
      findOneOrFail: jest.fn().mockResolvedValue(video()),
      update: jest.fn().mockResolvedValue({ affected: 1 }),
    };
    categories = { exists: jest.fn().mockResolvedValue(true) };
    service = new VideoEditService(
      videos as unknown as Repository<Video>,
      {
        findByUserId: jest.fn().mockResolvedValue({ id: 'channel-id' }),
      } as unknown as ChannelsService,
      categories as unknown as CategoriesService,
      {} as StorageService,
    );
  });

  describe('update', () => {
    it('refuses a category that does not exist', async () => {
      categories.exists.mockResolvedValue(false);

      await expect(
        service.update('user', 'abcdefghij1', { category_id: CATEGORY_ID }),
      ).rejects.toThrow(CategoryNotFoundException);
      expect(videos.update).not.toHaveBeenCalled();
    });

    it('refuses to remove the category of a published video', async () => {
      videos.update.mockResolvedValue({ affected: 0 });

      await expect(
        service.update('user', 'abcdefghij1', { category_id: null }),
      ).rejects.toThrow(VideoNotPublishableException);
    });

    it('writes only the sent columns', async () => {
      await service.update('user', 'abcdefghij1', {
        title: 'new',
        description: undefined,
      });

      expect(videos.update).toHaveBeenCalledWith(
        { id: 'video-id' },
        { title: 'new' },
      );
    });

    it('writes nothing for an empty body', async () => {
      await service.update('user', 'abcdefghij1', {});

      expect(videos.update).not.toHaveBeenCalled();
    });
  });

  describe('publish', () => {
    const publishable = { category_id: CATEGORY_ID };

    it.each([
      ['processing is not finished', { status: VideoStatus.PROCESSING }],
      ['processing failed', { status: VideoStatus.FAILED }],
      ['there is no title', { title: '  ' }],
      ['there is no category', { category_id: null }],
    ])('refuses when %s', async (_reason, overrides) => {
      videos.findOneBy.mockResolvedValue(
        video({ ...publishable, ...overrides }),
      );

      await expect(service.publish('user', 'abcdefghij1')).rejects.toThrow(
        VideoNotPublishableException,
      );
      expect(videos.update).not.toHaveBeenCalled();
    });

    it('refuses when the video changed before the update', async () => {
      videos.findOneBy.mockResolvedValue(video(publishable));
      videos.update.mockResolvedValue({ affected: 0 });

      await expect(service.publish('user', 'abcdefghij1')).rejects.toThrow(
        VideoNotPublishableException,
      );
    });
  });
});
