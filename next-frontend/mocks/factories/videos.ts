import type {
  Category,
  ChannelVideo,
  PublicVideo,
  Video,
} from "@/lib/api/contracts";

const baseVideo: Video = {
  public_id: "ready-video",
  title: "ready-video",
  description: null,
  category: null,
  visibility: "public",
  status: "processing",
  failure_reason: null,
  published_at: null,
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

/** Names as the upstream seeds them; ids are arbitrary UUIDs. */
export const CATEGORIES: Category[] = [
  "Música",
  "Jogos",
  "Educação",
  "Entretenimento",
  "Esportes",
  "Notícias",
  "Tecnologia",
  "Outros",
].map((name, index) => ({
  id: `00000000-0000-4000-8000-${String(index + 1).padStart(12, "0")}`,
  name,
}));

export const buildChannelVideo = (
  overrides: Partial<ChannelVideo> = {}
): ChannelVideo => ({
  public_id: "published-video",
  title: "Video",
  description: "A description",
  thumbnail_url: "http://storage.test/thumbnail.jpg",
  duration_seconds: 65,
  status: "ready",
  visibility: "public",
  published_at: "2026-12-01T00:00:00.000Z",
  created_at: "2026-12-01T00:00:00.000Z",
  views_count: 0,
  likes_count: 0,
  comments_count: 0,
  ...overrides,
});

export const buildPublicVideo = (
  overrides: Partial<PublicVideo> = {}
): PublicVideo => ({
  public_id: "published-video",
  title: "Video",
  thumbnail_url: "http://storage.test/thumbnail.jpg",
  duration_seconds: 65,
  published_at: "2026-12-01T00:00:00.000Z",
  ...overrides,
});
