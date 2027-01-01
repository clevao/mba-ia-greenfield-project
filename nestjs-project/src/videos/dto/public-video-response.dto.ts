export class PublicVideoDto {
  public_id: string;
  title: string;
  thumbnail_url: string | null;
  duration_seconds: number | null;
  published_at: string;
}

export class PublicVideoPageDto {
  items: PublicVideoDto[];
  page: number;
  limit: number;
  total: number;
}
