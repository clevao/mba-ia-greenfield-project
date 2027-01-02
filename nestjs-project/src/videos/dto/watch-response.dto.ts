import { CategoryResponseDto } from '../../categories/dto/category-response.dto';

export class WatchChannelDto {
  name: string;
  nickname: string;
}

export class WatchVideoDto {
  public_id: string;
  title: string;
  description: string | null;
  category: CategoryResponseDto | null;
  channel: WatchChannelDto;
  duration_seconds: number | null;
  width: number | null;
  height: number | null;
  thumbnail_url: string | null;
  published_at: string;
  views_count: number;
  playback_url: string;
  playback_expires_at: string;
}

export class SuggestedVideoDto {
  public_id: string;
  title: string;
  thumbnail_url: string | null;
  duration_seconds: number | null;
  published_at: string;
  views_count: number;
  channel: WatchChannelDto;
}

export class SuggestedVideoListDto {
  items: SuggestedVideoDto[];
}
