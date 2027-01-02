import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Not, Repository } from 'typeorm';
import { ChannelsService } from '../channels/channels.service';
import { PaginationQueryDto } from '../common/dto/pagination-query.dto';
import { StorageService } from '../storage/storage.service';
import {
  ChannelVideoDto,
  ChannelVideoPageDto,
} from './dto/channel-video-response.dto';
import {
  PublicVideoDto,
  PublicVideoPageDto,
} from './dto/public-video-response.dto';
import { Video, VideoStatus, VideoVisibility } from './entities/video.entity';
import { thumbnailKey } from './owner-video';

@Injectable()
export class ChannelVideosService {
  constructor(
    @InjectRepository(Video)
    private readonly videos: Repository<Video>,
    private readonly channelsService: ChannelsService,
    private readonly storage: StorageService,
  ) {}

  /** Every video of the user's channel, whatever its state, newest first. */
  async listOwn(
    userId: string,
    { page, limit }: PaginationQueryDto,
  ): Promise<ChannelVideoPageDto> {
    const channel = await this.channelsService.findByUserId(userId);
    if (!channel) return { items: [], page, limit, total: 0 };

    const [videos, total] = await this.videos.findAndCount({
      where: { channel_id: channel.id },
      order: { created_at: 'DESC', id: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });
    const items = await Promise.all(
      videos.map((video) => this.toDashboardItem(video)),
    );
    return { items, page, limit, total };
  }

  /** What anonymous visitors see: published, public and ready. */
  async listPublic(
    nickname: string,
    { page, limit }: PaginationQueryDto,
  ): Promise<PublicVideoPageDto> {
    const channel = await this.channelsService.getByNickname(nickname);
    const [videos, total] = await this.videos.findAndCount({
      where: {
        channel_id: channel.id,
        published_at: Not(IsNull()),
        visibility: VideoVisibility.PUBLIC,
        status: VideoStatus.READY,
      },
      order: { published_at: 'DESC', id: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });
    const items = await Promise.all(
      videos.map((video) => this.toPublicItem(video)),
    );
    return { items, page, limit, total };
  }

  private async toPublicItem(video: Video): Promise<PublicVideoDto> {
    return {
      public_id: video.public_id,
      title: video.title,
      thumbnail_url: await this.thumbnailUrl(video),
      duration_seconds: video.duration_seconds,
      published_at: video.published_at!.toISOString(),
    };
  }

  private async toDashboardItem(video: Video): Promise<ChannelVideoDto> {
    return {
      public_id: video.public_id,
      title: video.title,
      description: video.description,
      thumbnail_url: await this.thumbnailUrl(video),
      duration_seconds: video.duration_seconds,
      status: video.status,
      visibility: video.visibility,
      published_at: video.published_at?.toISOString() ?? null,
      created_at: video.created_at.toISOString(),
      views_count: video.view_count,
      // Likes and comments do not exist yet.
      likes_count: 0,
      comments_count: 0,
    };
  }

  private async thumbnailUrl(video: Video): Promise<string | null> {
    const key = thumbnailKey(video);
    return key ? this.storage.getDownloadUrl(key) : null;
  }
}
