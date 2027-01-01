import type { Video } from "@/lib/api/contracts";

const baseVideo: Video = {
  public_id: "ready-video",
  title: "ready-video",
  status: "processing",
  failure_reason: null,
  duration_seconds: null,
  width: null,
  height: null,
  video_codec: null,
  audio_codec: null,
  thumbnail_url: null,
  created_at: "2027-01-01T00:00:00.000Z",
};

export const buildVideo = (overrides: Partial<Video> = {}): Video => ({
  ...baseVideo,
  ...overrides,
});
