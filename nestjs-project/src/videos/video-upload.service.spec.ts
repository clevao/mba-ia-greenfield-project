import { getQueueToken } from '@nestjs/bullmq';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ChannelsService } from '../channels/channels.service';
import {
  InvalidPartNumberException,
  InvalidUploadStateException,
  UnsupportedVideoFormatException,
  UploadIncompleteException,
  VideoNotFoundException,
  VideoTooLargeException,
} from '../common/exceptions/domain.exception';
import storageConfig from '../config/storage.config';
import { StorageService } from '../storage/storage.service';
import { Video, VideoStatus } from './entities/video.entity';
import { VideoUploadService } from './video-upload.service';
import { VIDEO_PROCESSING_QUEUE } from './videos.constants';

const PART_SIZE = 10;

describe('VideoUploadService', () => {
  let service: VideoUploadService;
  const videos = {
    findOneBy: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    createQueryBuilder: jest.fn(),
  };
  const channels = { findByUserId: jest.fn() };
  const storage = {
    listParts: jest.fn(),
    completeMultipartUpload: jest.fn(),
    abortMultipartUpload: jest.fn(),
    getObjectSize: jest.fn(),
    getPartUploadUrl: jest.fn(),
  };
  const queue = { add: jest.fn() };

  const video = (overrides: Partial<Video> = {}): Partial<Video> => ({
    id: 'video-id',
    public_id: 'abcdefghij1',
    status: VideoStatus.DRAFT,
    upload_id: 'upload-id',
    size_bytes: 15,
    original_key: 'videos/video-id/original',
    ...overrides,
  });
  const completion = {
    parts: [
      { part_number: 1, etag: '"a"' },
      { part_number: 2, etag: 'b' },
    ],
  };
  const storedParts = [
    { partNumber: 1, etag: '"a"', size: 10 },
    { partNumber: 2, etag: '"b"', size: 5 },
  ];
  const request = { filename: 'a.mp4', content_type: 'video/mp4' };

  beforeEach(async () => {
    jest.resetAllMocks();
    channels.findByUserId.mockResolvedValue({ id: 'channel-id' });
    videos.findOneBy.mockResolvedValue(video());
    videos.update.mockResolvedValue({ affected: 1 });
    storage.listParts.mockResolvedValue(storedParts);
    storage.getObjectSize.mockResolvedValue(15);

    const module = await Test.createTestingModule({
      providers: [
        VideoUploadService,
        { provide: getRepositoryToken(Video), useValue: videos },
        { provide: ChannelsService, useValue: channels },
        { provide: StorageService, useValue: storage },
        { provide: getQueueToken(VIDEO_PROCESSING_QUEUE), useValue: queue },
        {
          provide: storageConfig.KEY,
          useValue: { partSize: PART_SIZE, urlExpirationSeconds: 60 },
        },
      ],
    }).compile();
    service = module.get(VideoUploadService);
  });

  describe('create', () => {
    it.each([
      ['a.avi', 'video/x-msvideo'],
      ['a.avi', 'video/mp4'],
      ['a.mp4', 'text/plain'],
    ])(
      'should reject %s (%s) before writing anything',
      async (filename, type) => {
        await expect(
          service.create('user', {
            filename,
            content_type: type,
            size_bytes: 1,
          }),
        ).rejects.toThrow(UnsupportedVideoFormatException);
        expect(videos.createQueryBuilder).not.toHaveBeenCalled();
      },
    );

    it('should reject a file above 10 GiB', async () => {
      await expect(
        service.create('user', { ...request, size_bytes: 10 * 1024 ** 3 + 1 }),
      ).rejects.toThrow(VideoTooLargeException);
      expect(videos.createQueryBuilder).not.toHaveBeenCalled();
    });
  });

  describe('ownership and state', () => {
    it('should report a video of another channel as not found', async () => {
      videos.findOneBy.mockResolvedValue(null);

      await expect(service.listParts('user', 'id')).rejects.toThrow(
        VideoNotFoundException,
      );
      expect(videos.findOneBy).toHaveBeenCalledWith({
        public_id: 'id',
        channel_id: 'channel-id',
      });
    });

    it('should refuse upload operations on a video that is not a draft', async () => {
      videos.findOneBy.mockResolvedValue(
        video({ status: VideoStatus.PROCESSING }),
      );

      await expect(service.abort('user', 'id')).rejects.toThrow(
        InvalidUploadStateException,
      );
    });

    it('should refuse URLs for parts beyond the file', async () => {
      await expect(service.createPartUrls('user', 'id', [3])).rejects.toThrow(
        InvalidPartNumberException,
      );
    });
  });

  describe('complete', () => {
    it('should queue the processing with the video id as job id', async () => {
      const result = await service.complete('user', 'id', completion);

      expect(result.status).toBe(VideoStatus.PROCESSING);
      expect(queue.add).toHaveBeenCalledWith(
        'video.process',
        { videoId: 'video-id' },
        expect.objectContaining({ jobId: 'video-id', attempts: 3 }),
      );
    });

    it('should reject a missing part', async () => {
      await expect(
        service.complete('user', 'id', { parts: [completion.parts[0]] }),
      ).rejects.toThrow(UploadIncompleteException);
      expect(storage.completeMultipartUpload).not.toHaveBeenCalled();
    });

    it('should reject a wrong ETag', async () => {
      storage.listParts.mockResolvedValue([
        storedParts[0],
        { ...storedParts[1], etag: '"other"' },
      ]);

      await expect(service.complete('user', 'id', completion)).rejects.toThrow(
        UploadIncompleteException,
      );
      expect(queue.add).not.toHaveBeenCalled();
    });

    it('should not queue when another request already claimed the video', async () => {
      videos.update.mockResolvedValue({ affected: 0 });

      await expect(service.complete('user', 'id', completion)).rejects.toThrow(
        InvalidUploadStateException,
      );
      expect(storage.completeMultipartUpload).not.toHaveBeenCalled();
      expect(queue.add).not.toHaveBeenCalled();
    });

    it('should return the video to draft when the storage fails', async () => {
      storage.completeMultipartUpload.mockRejectedValue(new Error('down'));

      await expect(service.complete('user', 'id', completion)).rejects.toThrow(
        'down',
      );
      expect(videos.update).toHaveBeenLastCalledWith('video-id', {
        status: VideoStatus.DRAFT,
      });
    });

    it('should mark the video failed when the job cannot be published', async () => {
      queue.add.mockRejectedValue(new Error('redis down'));

      await expect(service.complete('user', 'id', completion)).rejects.toThrow(
        'redis down',
      );
      expect(videos.update).toHaveBeenLastCalledWith('video-id', {
        status: VideoStatus.FAILED,
        failure_reason: 'Could not queue the video for processing',
      });
    });
  });
});
