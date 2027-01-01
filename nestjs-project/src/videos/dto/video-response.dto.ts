export class VideoResponseDto {
  public_id: string;
  title: string;
  status: string;
  failure_reason: string | null;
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
