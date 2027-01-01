import type { Repository } from 'typeorm';
import type { ChannelsService } from '../channels/channels.service';
import { VideoNotFoundException } from '../common/exceptions/domain.exception';
import type { Video } from './entities/video.entity';

/** A video of another channel is reported as not found. */
export async function findOwnedVideo(
  videos: Repository<Video>,
  channelsService: ChannelsService,
  userId: string,
  publicId: string,
): Promise<Video> {
  const channel = await channelsService.findByUserId(userId);
  const video =
    channel &&
    (await videos.findOneBy({ public_id: publicId, channel_id: channel.id }));
  if (!video) throw new VideoNotFoundException();
  return video;
}
