import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ChannelsService } from '../channels/channels.service';
import {
  VideoNotFoundException,
  VideoNotReadyException,
} from '../common/exceptions/domain.exception';
import storageConfig from '../config/storage.config';
import { StorageService } from '../storage/storage.service';
import { Video, VideoStatus } from './entities/video.entity';
import { VideoDeliveryService } from './video-delivery.service';

describe('VideoDeliveryService', () => {
  let service: VideoDeliveryService;
  const videos = { findOneBy: jest.fn() };
  const channels = { findByUserId: jest.fn() };
  const storage = { getDownloadUrl: jest.fn() };

  beforeEach(async () => {
    jest.resetAllMocks();
    channels.findByUserId.mockResolvedValue({ id: 'channel-id' });
    storage.getDownloadUrl.mockResolvedValue('signed-url');

    const module = await Test.createTestingModule({
      providers: [
        VideoDeliveryService,
        { provide: getRepositoryToken(Video), useValue: videos },
        { provide: ChannelsService, useValue: channels },
        { provide: StorageService, useValue: storage },
        {
          provide: storageConfig.KEY,
          useValue: { urlExpirationSeconds: 60 },
        },
      ],
    }).compile();
    service = module.get(VideoDeliveryService);
  });

  it('should search only in the channel of the user', async () => {
    videos.findOneBy.mockResolvedValue(null);

    await expect(service.getVideo('user', 'id')).rejects.toThrow(
      VideoNotFoundException,
    );
    expect(videos.findOneBy).toHaveBeenCalledWith({
      public_id: 'id',
      channel_id: 'channel-id',
    });
  });

  it.each([VideoStatus.DRAFT, VideoStatus.PROCESSING, VideoStatus.FAILED])(
    'should refuse stream and download of a %s video',
    async (status) => {
      videos.findOneBy.mockResolvedValue({ status });

      await expect(service.getStreamUrl('user', 'id')).rejects.toThrow(
        VideoNotReadyException,
      );
      await expect(service.getDownloadUrl('user', 'id')).rejects.toThrow(
        VideoNotReadyException,
      );
      expect(storage.getDownloadUrl).not.toHaveBeenCalled();
    },
  );

  it('should download the original under a sanitized name', async () => {
    videos.findOneBy.mockResolvedValue({
      status: VideoStatus.READY,
      original_key: 'videos/id/original',
      original_filename: '../a\nb.mp4',
    });

    await service.getDownloadUrl('user', 'id');

    expect(storage.getDownloadUrl).toHaveBeenCalledWith('videos/id/original', {
      filename: '.._a_b.mp4',
    });
  });
});
