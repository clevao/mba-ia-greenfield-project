import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { VideoNotFoundException } from '../common/exceptions/domain.exception';
import storageConfig from '../config/storage.config';
import { StorageService } from '../storage/storage.service';
import { Video } from './entities/video.entity';
import { WatchService } from './watch.service';

describe('WatchService', () => {
  const NOW = new Date('2026-01-01T00:00:00.000Z');
  const videos = { findOne: jest.fn() };
  const storage = { getDownloadUrl: jest.fn() };
  let service: WatchService;

  const video = (overrides: Partial<Video> = {}) => ({
    public_id: 'abc',
    title: 'minha aula',
    description: 'texto',
    category: { id: 'category', name: 'Jogos', position: 2 },
    channel: { id: 'channel', name: 'Canal', nickname: 'canal' },
    duration_seconds: 2.5,
    width: 320,
    height: 240,
    thumbnail_key: 'videos/id/thumbnail.jpg',
    custom_thumbnail_key: null,
    playback_key: 'videos/id/playback.mp4',
    original_key: 'videos/id/original',
    original_filename: 'minha aula.mp4',
    published_at: new Date('2025-12-01T00:00:00.000Z'),
    view_count: 7,
    ...overrides,
  });

  beforeEach(async () => {
    jest.useFakeTimers().setSystemTime(NOW);
    videos.findOne.mockReset();
    storage.getDownloadUrl
      .mockReset()
      .mockImplementation((key: string) => Promise.resolve(`signed:${key}`));
    const module = await Test.createTestingModule({
      providers: [
        WatchService,
        { provide: getRepositoryToken(Video), useValue: videos },
        { provide: StorageService, useValue: storage },
        {
          provide: storageConfig.KEY,
          useValue: {
            urlExpirationSeconds: 3600,
            playbackUrlExpirationSeconds: 21600,
          },
        },
      ],
    }).compile();
    service = module.get(WatchService);
  });

  afterEach(() => jest.useRealTimers());

  describe('getVideo', () => {
    it('should describe the video without internal fields', async () => {
      videos.findOne.mockResolvedValue(video());

      await expect(service.getVideo('abc')).resolves.toEqual({
        public_id: 'abc',
        title: 'minha aula',
        description: 'texto',
        category: { id: 'category', name: 'Jogos' },
        channel: { name: 'Canal', nickname: 'canal' },
        duration_seconds: 2.5,
        width: 320,
        height: 240,
        thumbnail_url: 'signed:videos/id/thumbnail.jpg',
        published_at: '2025-12-01T00:00:00.000Z',
        views_count: 7,
        playback_url: 'signed:videos/id/playback.mp4',
        playback_expires_at: '2026-01-01T06:00:00.000Z',
      });
    });

    it('should sign only the playback URL for the longer lifetime', async () => {
      videos.findOne.mockResolvedValue(video());

      await service.getVideo('abc');

      expect(storage.getDownloadUrl).toHaveBeenCalledWith(
        'videos/id/playback.mp4',
        { expiresInSeconds: 21600 },
      );
      expect(storage.getDownloadUrl).toHaveBeenCalledWith(
        'videos/id/thumbnail.jpg',
      );
    });

    it('should report an unwatchable video as not found', async () => {
      videos.findOne.mockResolvedValue(null);

      await expect(service.getVideo('abc')).rejects.toThrow(
        VideoNotFoundException,
      );
      expect(storage.getDownloadUrl).not.toHaveBeenCalled();
    });
  });

  describe('getDownloadUrl', () => {
    it('should sign the original under a sanitized name for one hour', async () => {
      videos.findOne.mockResolvedValue(
        video({ original_filename: '../a\nb.mp4' }),
      );

      await expect(service.getDownloadUrl('abc')).resolves.toEqual({
        url: 'signed:videos/id/original',
        expires_at: '2026-01-01T01:00:00.000Z',
      });
      expect(storage.getDownloadUrl).toHaveBeenCalledWith(
        'videos/id/original',
        { filename: '.._a_b.mp4' },
      );
    });
  });
});
