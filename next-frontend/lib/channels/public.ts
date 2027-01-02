import "server-only";

import type { PublicChannel, PublicVideoPage } from "@/lib/api/contracts";
import { upstream } from "@/lib/api/upstream";

export const PUBLIC_PAGE_SIZE = 20;

export type PublicChannelResult =
  | { found: true; channel: PublicChannel; videos: PublicVideoPage }
  | { found: false };

/**
 * What an anonymous visitor sees of a channel, read on each request (TD-02).
 * A nickname without a channel is a result; any other failure throws.
 */
export async function getPublicChannel(
  nickname: string,
  page: number
): Promise<PublicChannelResult> {
  const [channel, videos] = await Promise.all([
    upstream.GET("/channels/{nickname}", {
      params: { path: { nickname } },
      cache: "no-store",
    }),
    upstream.GET("/channels/{nickname}/videos", {
      params: {
        path: { nickname },
        query: { page, limit: PUBLIC_PAGE_SIZE },
      },
      cache: "no-store",
    }),
  ]);

  // Widened: the generated types do not list every status the API can answer.
  const statuses: number[] = [channel.response.status, videos.response.status];
  if (statuses.includes(404)) return { found: false };

  if (!channel.data || !videos.data) {
    throw new Error(`Could not read the channel (${statuses.join(", ")})`);
  }

  return { found: true, channel: channel.data, videos: videos.data };
}
