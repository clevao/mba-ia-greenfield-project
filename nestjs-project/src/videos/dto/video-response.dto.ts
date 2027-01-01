import { CategoryResponseDto } from '../../categories/dto/category-response.dto';

export class VideoResponseDto {
  public_id: string;
  title: string;
  description: string | null;
  category: CategoryResponseDto | null;
  visibility: string;
  status: string;
  failure_reason: string | null;
  published_at: string | null;
  duration_seconds: number | null;
  width: number | null;
  height: number | null;
  video_codec: string | null;
  audio_codec: string | null;
  thumbnail_url: string | null;
  created_at: string;
}

export class VideoUrlResponseDto {
  url: string;
  expires_at: string;
}
