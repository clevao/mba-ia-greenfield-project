import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { type Job, UnrecoverableError } from 'bullmq';
import { StorageService } from '../../storage/storage.service';
import { Video, VideoStatus } from '../entities/video.entity';
import type { VideoProcessJobData } from '../videos.constants';
import { FfmpegService, InvalidVideoError } from './ffmpeg.service';
import { VideoProcessor } from './video.processor';

describe('VideoProcessor', () => {
  let processor: VideoProcessor;
  const videos = { findOneBy: jest.fn(), update: jest.fn() };
  const storage = { downloadToFile: jest.fn(), uploadFile: jest.fn() };
  const ffmpeg = {
    probe: jest.fn(),
    createPlayback: jest.fn(),
    createThumbnail: jest.fn(),
  };

  const job = (attemptsMade = 0) =>
    ({
      data: { videoId: 'video-id' },
      attemptsMade,
      opts: { attempts: 3 },
    }) as Job<VideoProcessJobData>;
  const metadata = (videoCodec: string, audioCodec: string | null) => ({
    durationSeconds: 20,
    width: 320,
    height: 240,
    videoCodec,
    audioCodec,
  });

  beforeEach(async () => {
    jest.resetAllMocks();
    videos.findOneBy.mockResolvedValue({
      id: 'video-id',
      status: VideoStatus.PROCESSING,
      original_key: 'videos/video-id/original',
    });
    ffmpeg.probe.mockResolvedValue(metadata('h264', 'aac'));

    const module = await Test.createTestingModule({
      providers: [
        VideoProcessor,
        { provide: getRepositoryToken(Video), useValue: videos },
        { provide: StorageService, useValue: storage },
        { provide: FfmpegService, useValue: ffmpeg },
      ],
    }).compile();
    processor = module.get(VideoProcessor);
  });

  it.each([
    ['h264', 'aac', true],
    ['h264', null, true],
    ['h264', 'opus', false],
    ['vp9', 'aac', false],
  ])('should decide on %s/%s: remux=%s', async (video, audio, remux) => {
    ffmpeg.probe.mockResolvedValue(metadata(video, audio));

    await processor.process(job());

    expect(ffmpeg.createPlayback).toHaveBeenCalledWith(
      expect.any(String),
      expect.any(String),
      { remux },
    );
  });

  it('should take the thumbnail at 10% and mark the video ready', async () => {
    await processor.process(job());

    expect(ffmpeg.createThumbnail).toHaveBeenCalledWith(
      expect.any(String),
      expect.any(String),
      2,
    );
    expect(videos.update).toHaveBeenCalledWith(
      { id: 'video-id', status: VideoStatus.PROCESSING },
      expect.objectContaining({ status: VideoStatus.READY }),
    );
  });

  it('should ignore a video that is no longer processing', async () => {
    videos.findOneBy.mockResolvedValue({ status: VideoStatus.READY });

    await processor.process(job());

    expect(storage.downloadToFile).not.toHaveBeenCalled();
  });

  it('should not retry an invalid video', async () => {
    ffmpeg.probe.mockRejectedValue(new InvalidVideoError('bad'));

    await expect(processor.process(job())).rejects.toThrow(UnrecoverableError);
  });

  it('should let a transient error be retried', async () => {
    storage.downloadToFile.mockRejectedValue(new Error('network'));

    await expect(processor.process(job())).rejects.toThrow('network');
    await processor.onFailed(job(1), new Error('network'));

    expect(videos.update).not.toHaveBeenCalled();
  });

  it.each([
    ['an invalid video', job(1), new UnrecoverableError('bad')],
    ['the last attempt', job(3), new Error('network')],
  ])('should mark the video failed after %s', async (_label, failed, error) => {
    await processor.onFailed(failed, error);

    expect(videos.update).toHaveBeenCalledWith(
      { id: 'video-id', status: VideoStatus.PROCESSING },
      {
        status: VideoStatus.FAILED,
        failure_reason: expect.any(String) as string,
      },
    );
  });
});
