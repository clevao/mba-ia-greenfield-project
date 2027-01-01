import { randomUUID } from 'crypto';
import { writeFile, rm, mkdtemp } from 'fs/promises';
import { tmpdir } from 'os';
import { join } from 'path';
import type { DataSource } from 'typeorm';
import type { StorageService } from '../storage/storage.service';
import { Video, VideoStatus } from '../videos/entities/video.entity';

export const ORIGINAL_CONTENT = 'original file '.repeat(20);
export const PLAYBACK_CONTENT = 'playback file '.repeat(20);
export const THUMBNAIL_CONTENT = 'thumbnail';

/** Inserts a processed video with its files, without running the worker. */
export async function seedReadyVideo(
  dataSource: DataSource,
  storage: StorageService,
  channelId: string,
): Promise<Video> {
  const id = randomUUID();
  const keys = {
    original_key: `videos/${id}/original`,
    playback_key: `videos/${id}/playback.mp4`,
    thumbnail_key: `videos/${id}/thumbnail.jpg`,
  };

  const directory = await mkdtemp(join(tmpdir(), 'seed-'));
  const files = [
    [keys.original_key, ORIGINAL_CONTENT],
    [keys.playback_key, PLAYBACK_CONTENT],
    [keys.thumbnail_key, THUMBNAIL_CONTENT],
  ];
  for (const [index, [key, content]] of files.entries()) {
    const path = join(directory, String(index));
    await writeFile(path, content);
    await storage.uploadFile(key, path, 'application/octet-stream');
  }
  await rm(directory, { recursive: true, force: true });

  return dataSource.getRepository(Video).save({
    id,
    public_id: id.slice(0, 11),
    channel_id: channelId,
    title: 'minha aula',
    original_filename: 'minha aula.mp4',
    content_type: 'video/mp4',
    size_bytes: ORIGINAL_CONTENT.length,
    status: VideoStatus.READY,
    duration_seconds: 2.5,
    width: 320,
    height: 240,
    video_codec: 'h264',
    audio_codec: 'aac',
    ...keys,
  });
}
