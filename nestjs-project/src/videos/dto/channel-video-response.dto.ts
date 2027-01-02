export class ChannelVideoDto {
  public_id: string;
  title: string;
  description: string | null;
  thumbnail_url: string | null;
  duration_seconds: number | null;
  status: string;
  visibility: string;
  published_at: string | null;
  created_at: string;
  views_count: number;
  likes_count: number;
  comments_count: number;
}

export class ChannelVideoPageDto {
  items: ChannelVideoDto[];
  page: number;
  limit: number;
  total: number;
}
