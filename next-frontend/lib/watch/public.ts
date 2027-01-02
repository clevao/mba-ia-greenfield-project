import "server-only";

import { cache } from "react";

import type { WatchSuggestion, WatchVideo } from "@/lib/api/contracts";
import { upstream } from "@/lib/api/upstream";

export type WatchPageResult =
  | { found: true; video: WatchVideo; suggestions: WatchSuggestion[] }
  | { found: false };

/**
 * The video as an anonymous visitor reads it, once per request (TD-04).
 * `null` when there is none to watch; any other failure throws.
 */
export const getWatchVideo = cache(
  async (publicId: string): Promise<WatchVideo | null> => {
    const { data, response } = await upstream.GET("/watch/{publicId}", {
      params: { path: { publicId } },
      cache: "no-store",
    });

    // Widened: the generated types do not list every status the API can answer.
    const status: number = response.status;
    if (status === 404) return null;
    if (!data) throw new Error(`Could not read the video (${status})`);

    return data;
  }
);

/** The sidebar is optional: a failure here leaves it empty. */
async function getSuggestions(publicId: string): Promise<WatchSuggestion[]> {
  try {
    const { data } = await upstream.GET("/watch/{publicId}/suggestions", {
      params: { path: { publicId } },
      cache: "no-store",
    });
    return data?.items ?? [];
  } catch {
    return [];
  }
}

export async function getWatchPage(publicId: string): Promise<WatchPageResult> {
  const [video, suggestions] = await Promise.all([
    getWatchVideo(publicId),
    getSuggestions(publicId),
  ]);

  return video ? { found: true, video, suggestions } : { found: false };
}
