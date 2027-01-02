import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { VideoNotFoundException } from '../common/exceptions/domain.exception';
import queueConfig from '../config/queue.config';
import { Video } from './entities/video.entity';
import { REDIS_CLIENT } from './redis.provider';
import { ViewCountService } from './view-count.service';

describe('ViewCountService', () => {
  const videos = { findOne: jest.fn(), increment: jest.fn() };
  const redis = { set: jest.fn(), quit: jest.fn() };
  let service: ViewCountService;

  beforeEach(async () => {
    jest.resetAllMocks();
    videos.findOne.mockResolvedValue({ id: 'id', public_id: 'abc' });
    const module = await Test.createTestingModule({
      providers: [
        ViewCountService,
        { provide: getRepositoryToken(Video), useValue: videos },
        { provide: REDIS_CLIENT, useValue: redis },
        { provide: queueConfig.KEY, useValue: { prefix: 'test' } },
      ],
    }).compile();
    service = module.get(ViewCountService);
  });

  it('should count a view when the key is new', async () => {
    redis.set.mockResolvedValue('OK');

    await service.register('abc', 'viewer');

    expect(redis.set).toHaveBeenCalledWith(
      'test:view:abc:viewer',
      '1',
      'EX',
      3600,
      'NX',
    );
    expect(videos.increment).toHaveBeenCalledWith(
      { id: 'id' },
      'view_count',
      1,
    );
  });

  it('should not count again while the key exists', async () => {
    redis.set.mockResolvedValue(null);

    await service.register('abc', 'viewer');

    expect(videos.increment).not.toHaveBeenCalled();
  });

  it('should not touch Redis for an unwatchable video', async () => {
    videos.findOne.mockResolvedValue(null);

    await expect(service.register('abc', 'viewer')).rejects.toThrow(
      VideoNotFoundException,
    );
    expect(redis.set).not.toHaveBeenCalled();
  });
});
