import { Category } from '../../categories/entities/category.entity';
import { DataSource, Repository } from 'typeorm';
import { RefreshToken } from '../../auth/entities/refresh-token.entity';
import { VerificationToken } from '../../auth/entities/verification-token.entity';
import { Channel } from '../../channels/entities/channel.entity';
import {
  cleanAllTables,
  createTestDataSource,
} from '../../test/create-test-data-source';
import { User } from '../../users/entities/user.entity';
import { Video, VideoStatus, VideoVisibility } from './video.entity';

const ALL_ENTITIES = [
  User,
  Channel,
  RefreshToken,
  VerificationToken,
  Video,
  Category,
];

describe('Video entity (integration)', () => {
  let dataSource: DataSource;
  let videos: Repository<Video>;
  let channel: Channel;

  const videoData = (overrides: Partial<Video> = {}): Partial<Video> => ({
    public_id: 'abcdefghij1',
    channel_id: channel.id,
    title: 'holiday',
    original_filename: 'holiday.mp4',
    content_type: 'video/mp4',
    size_bytes: 10 * 1024 ** 3,
    original_key: 'videos/id/original',
    ...overrides,
  });

  beforeAll(async () => {
    dataSource = createTestDataSource(ALL_ENTITIES);
    await dataSource.initialize();
    videos = dataSource.getRepository(Video);
  });

  afterAll(async () => {
    await cleanAllTables(dataSource);
    await dataSource.destroy();
  });

  beforeEach(async () => {
    await cleanAllTables(dataSource);
    const user = await dataSource
      .getRepository(User)
      .save({ email: 'owner@example.com', password: 'hashed' });
    channel = await dataSource
      .getRepository(Channel)
      .save({ name: 'owner', nickname: 'owner', user_id: user.id });
  });

  it('should default status to draft and leave processing fields empty', async () => {
    const { id } = await videos.save(videoData());

    const video = await videos.findOneByOrFail({ id });

    expect(video.status).toBe(VideoStatus.DRAFT);
    expect(video.playback_key).toBeNull();
    expect(video.duration_seconds).toBeNull();
    expect(video.failure_reason).toBeNull();
  });

  it('should read size and duration back as numbers', async () => {
    const { id } = await videos.save(videoData({ duration_seconds: 12.345 }));

    const video = await videos.findOneByOrFail({ id });

    expect(video.size_bytes).toBe(10 * 1024 ** 3);
    expect(video.duration_seconds).toBe(12.345);
  });

  it('should reject two videos with the same public_id', async () => {
    await videos.insert(videoData());

    await expect(videos.insert(videoData())).rejects.toThrow(/unique/i);
  });

  it('should reject a video without an existing channel', async () => {
    await expect(
      videos.insert(
        videoData({ channel_id: '00000000-0000-0000-0000-000000000000' }),
      ),
    ).rejects.toThrow(/foreign key/i);
  });

  it('should default to public and unpublished, without a category', async () => {
    const { id } = await videos.save(videoData());

    const video = await videos.findOneByOrFail({ id });

    expect(video.visibility).toBe(VideoVisibility.PUBLIC);
    expect(video.published_at).toBeNull();
    expect(video.category_id).toBeNull();
    expect(video.description).toBeNull();
  });

  it('should default view_count to zero', async () => {
    const { id } = await videos.save(videoData());

    const video = await videos.findOneByOrFail({ id });

    expect(video.view_count).toBe(0);
  });

  it('should reject a category that does not exist', async () => {
    await expect(
      videos.insert(
        videoData({ category_id: '00000000-0000-0000-0000-000000000000' }),
      ),
    ).rejects.toThrow(/foreign key/i);
  });

  it('should load the videos of a channel', async () => {
    await videos.insert(videoData());

    const found = await dataSource.getRepository(Channel).findOneOrFail({
      where: { id: channel.id },
      relations: { videos: true },
    });

    expect(found.videos).toHaveLength(1);
  });
});
