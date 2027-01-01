import { randomUUID } from 'crypto';
import type { DataSource } from 'typeorm';
import { Video, VideoStatus } from '../videos/entities/video.entity';

/** Inserts a video row without files in the storage; ready by default. */
export function seedVideo(
  dataSource: DataSource,
  channelId: string,
  overrides: Partial<Video> = {},
): Promise<Video> {
  const id = randomUUID();
  return dataSource.getRepository(Video).save({
    id,
    public_id: id.slice(0, 11),
    channel_id: channelId,
    title: 'minha aula',
    original_filename: 'minha aula.mp4',
    content_type: 'video/mp4',
    size_bytes: 1,
    original_key: `videos/${id}/original`,
    status: VideoStatus.READY,
    ...overrides,
  });
}
