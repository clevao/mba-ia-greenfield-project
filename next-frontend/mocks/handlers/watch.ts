import { http, HttpResponse } from "msw";

import type {
  WatchDownload,
  WatchSuggestions,
  WatchVideo,
} from "@/lib/api/contracts";
import { env } from "@/lib/env";
import { buildWatchSuggestion, buildWatchVideo } from "@/mocks/factories/videos";
import { fail } from "@/mocks/handlers/_fail";

/*
 * Reserved triggers (public_id):
 *   missing-video → 404 on every route    broken-video → 500 on every route
 *   broken-suggestions → 500 on the suggestions only
 *   no-suggestions → no items
 *   no-description / short-description → the description says so
 *   unplayable-video → the storage answers 404 to the playback URL
 *   unlisted-video → readable by link, like any other
 * Any other id has a long description and suggestions.
 */

const LONG_DESCRIPTION = Array.from(
  { length: 12 },
  (_, index) => `Description line ${index + 1}`
).join("\n");

const DESCRIPTIONS: Record<string, string | null> = {
  "no-description": null,
  "short-description": "A short description",
};

/** "suggested-video-1" → "Suggested video 1". */
const titleOf = (publicId: string) => {
  const words = publicId.replaceAll("-", " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
};

function refusal(publicId: string): Response | undefined {
  if (publicId === "missing-video") return fail(404, "VIDEO_NOT_FOUND");
  if (publicId === "broken-video") return fail(500, "INTERNAL_ERROR");
}

const expiresAt = "2027-01-02T06:00:00.000Z";

export const handlers = [
  http.get(`${env.API_URL}/watch/:publicId`, ({ params }) => {
    const publicId = String(params.publicId);
    return (
      refusal(publicId) ??
      HttpResponse.json<WatchVideo>(
        buildWatchVideo({
          public_id: publicId,
          title: titleOf(publicId),
          description:
            publicId in DESCRIPTIONS ? DESCRIPTIONS[publicId] : LONG_DESCRIPTION,
          playback_url: `http://storage.test/watch/${publicId}/video`,
          playback_expires_at: expiresAt,
        })
      )
    );
  }),

  http.get(`${env.API_URL}/watch/:publicId/download`, ({ params }) => {
    const publicId = String(params.publicId);
    return (
      refusal(publicId) ??
      HttpResponse.json<WatchDownload>({
        url: `http://storage.test/watch/${publicId}/download`,
        expires_at: expiresAt,
      })
    );
  }),

  http.post(`${env.API_URL}/watch/:publicId/views`, ({ params, request }) => {
    const refused = refusal(String(params.publicId));
    if (refused) return refused;
    if (!request.headers.get("X-Viewer-Id")) {
      return fail(400, "VALIDATION_ERROR");
    }
    return new HttpResponse(null, { status: 204 });
  }),

  http.get(`${env.API_URL}/watch/:publicId/suggestions`, ({ params }) => {
    const publicId = String(params.publicId);
    if (publicId === "broken-suggestions") return fail(500, "INTERNAL_ERROR");
    return (
      refusal(publicId) ??
      HttpResponse.json<WatchSuggestions>({
        items:
          publicId === "no-suggestions"
            ? []
            : [1, 2, 3].map((number) =>
                buildWatchSuggestion({
                  public_id: `suggested-video-${number}`,
                  title: `Suggested video ${number}`,
                })
              ),
      })
    );
  }),
];
