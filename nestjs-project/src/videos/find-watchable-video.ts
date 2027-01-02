import { IsNull, Not, type Repository } from 'typeorm';
import { VideoNotFoundException } from '../common/exceptions/domain.exception';
import { Video, VideoStatus } from './entities/video.entity';

/**
 * A processed and published video, public or unlisted. Anything else is
 * reported as not found, even to its owner.
 */
export async function findWatchableVideo(
  videos: Repository<Video>,
  publicId: string,
): Promise<Video> {
  const video = await videos.findOne({
    where: {
      public_id: publicId,
      status: VideoStatus.READY,
      published_at: Not(IsNull()),
    },
    relations: { channel: true, category: true },
  });
  if (!video) throw new VideoNotFoundException();
  return video;
}
