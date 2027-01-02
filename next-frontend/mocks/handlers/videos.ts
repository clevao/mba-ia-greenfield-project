import { http, HttpResponse } from "msw";

import { buildVideo, CATEGORIES } from "@/mocks/factories/videos";
import { fail } from "@/mocks/handlers/_fail";
import type { UpdateVideoDto, Video } from "@/lib/api/contracts";
import type { paths } from "@/lib/api/types.gen";
import { env } from "@/lib/env";

/*
 * Reserved triggers (prefix of the file name / public_id):
 *   too-large* → 413      unsupported* → 415
 *   resume-video* → part 1 already stored
 *   missing-video* → 404  not-uploading* → 409 INVALID_UPLOAD_STATE
 *   incomplete-video* → 409 UPLOAD_INCOMPLETE on complete
 *   ready-video* → processing on the first read, ready afterwards
 *   failed-video* → failed
 *   draft-video* → ready, not published, no category
 *   processing-video* → always processing
 *   published-video* → ready and published, with description and category
 *   unpublishable-video* → 409 VIDEO_NOT_PUBLISHABLE on publish
 *   big-thumbnail* → 413 on the thumbnail
 */

type Create = paths["/videos"]["post"];
type Parts = paths["/videos/{publicId}/upload/parts"]["get"];
type PartUrls = paths["/videos/{publicId}/upload/part-urls"]["post"];
type Complete = paths["/videos/{publicId}/upload/complete"]["post"];

export const MOCK_PART_SIZE = 1024 * 1024;
export const MOCK_STORAGE_URL = "http://storage.test";
const EXPIRES_AT = "2099-01-01T00:00:00.000Z";
const PUBLISHED_AT = "2026-12-01T00:00:00.000Z";

const reads = new Map<string, number>();
// Drafts whose parts are still on the way: the upstream answers them as `draft`.
const sending = new Set<string>();

const partUrl = (publicId: string, partNumber: number) => ({
  part_number: partNumber,
  url: `${MOCK_STORAGE_URL}/${publicId}/${partNumber}`,
});

/** The stored video behind a `public_id`, chosen by its prefix. */
function videoFor(publicId: string, reading = 1): Video {
  const base = { public_id: publicId, title: publicId };
  const processed = {
    ...base,
    status: "ready",
    duration_seconds: 65,
    width: 1920,
    height: 1080,
    thumbnail_url: `${MOCK_STORAGE_URL}/${publicId}/thumbnail.jpg`,
  };

  if (publicId.startsWith("failed-video")) {
    return buildVideo({
      ...base,
      status: "failed",
      failure_reason: "Unreadable video stream",
    });
  }
  if (publicId.startsWith("published-video")) {
    return buildVideo({
      ...processed,
      title: "Published video",
      description: "Already published",
      category: CATEGORIES[0],
      published_at: PUBLISHED_AT,
    });
  }
  if (publicId.startsWith("draft-video")) return buildVideo(processed);
  if (publicId.startsWith("ready-video") && reading > 1) {
    return buildVideo(processed);
  }
  return buildVideo(base);
}

/** Errors shared by the routes that need an upload in progress. */
function uploadGuard(publicId: string) {
  if (publicId.startsWith("missing-video")) return fail(404, "VIDEO_NOT_FOUND");
  if (publicId.startsWith("not-uploading")) {
    return fail(409, "INVALID_UPLOAD_STATE");
  }
  return null;
}

export const handlers = [
  http.post(`${env.API_URL}/videos`, async ({ request }) => {
    const body = (await request.json()) as Create["requestBody"]["content"]["application/json"];
    const publicId = body.filename.replace(/\.[^.]+$/, "");

    if (publicId.startsWith("too-large")) return fail(413, "VIDEO_TOO_LARGE");
    if (publicId.startsWith("unsupported")) {
      return fail(415, "UNSUPPORTED_VIDEO_FORMAT");
    }

    reads.delete(publicId);
    sending.add(publicId);
    const partCount = Math.ceil(body.size_bytes / MOCK_PART_SIZE);

    return HttpResponse.json<Create["responses"][201]["content"]["application/json"]>(
      {
        public_id: publicId,
        status: "draft",
        part_size: MOCK_PART_SIZE,
        part_count: partCount,
        parts: Array.from({ length: Math.min(partCount, 100) }, (_, i) =>
          partUrl(publicId, i + 1)
        ),
        expires_at: EXPIRES_AT,
      },
      { status: 201 }
    );
  }),

  http.get(`${env.API_URL}/videos/:publicId/upload/parts`, ({ params }) => {
    const publicId = String(params.publicId);
    const blocked = uploadGuard(publicId);
    if (blocked) return blocked;

    return HttpResponse.json<Parts["responses"][200]["content"]["application/json"]>({
      parts: publicId.startsWith("resume-video")
        ? [{ part_number: 1, etag: '"etag-1"', size_bytes: MOCK_PART_SIZE }]
        : [],
    });
  }),

  http.post(
    `${env.API_URL}/videos/:publicId/upload/part-urls`,
    async ({ params, request }) => {
      const publicId = String(params.publicId);
      const blocked = uploadGuard(publicId);
      if (blocked) return blocked;

      const { part_numbers } = (await request.json()) as PartUrls["requestBody"]["content"]["application/json"];
      if (!part_numbers?.length || part_numbers.some((n) => n < 1)) {
        return fail(400, "VALIDATION_ERROR");
      }

      return HttpResponse.json<PartUrls["responses"][200]["content"]["application/json"]>({
        parts: part_numbers.map((n) => partUrl(publicId, n)),
        expires_at: EXPIRES_AT,
      });
    }
  ),

  http.post(`${env.API_URL}/videos/:publicId/upload/complete`, ({ params }) => {
    const publicId = String(params.publicId);
    const blocked = uploadGuard(publicId);
    if (blocked) return blocked;
    if (publicId.startsWith("incomplete-video")) {
      return fail(409, "UPLOAD_INCOMPLETE");
    }

    sending.delete(publicId);

    return HttpResponse.json<Complete["responses"][202]["content"]["application/json"]>(
      { public_id: publicId, status: "processing" },
      { status: 202 }
    );
  }),

  http.delete(`${env.API_URL}/videos/:publicId/upload`, ({ params }) => {
    return (
      uploadGuard(String(params.publicId)) ??
      new HttpResponse(null, { status: 204 })
    );
  }),

  http.get(`${env.API_URL}/videos/:publicId`, ({ params }) => {
    const publicId = String(params.publicId);
    if (publicId.startsWith("missing-video")) {
      return fail(404, "VIDEO_NOT_FOUND");
    }

    if (publicId.startsWith("ready-video") && sending.has(publicId)) {
      return HttpResponse.json<Video>(
        buildVideo({ public_id: publicId, title: publicId, status: "draft" })
      );
    }

    const count = (reads.get(publicId) ?? 0) + 1;
    reads.set(publicId, count);
    return HttpResponse.json<Video>(videoFor(publicId, count));
  }),

  // The writes echo what they receive and keep no state.
  http.patch(`${env.API_URL}/videos/:publicId`, async ({ params, request }) => {
    const publicId = String(params.publicId);
    if (publicId.startsWith("missing-video")) {
      return fail(404, "VIDEO_NOT_FOUND");
    }

    const { category_id, ...changes } = (await request.json()) as UpdateVideoDto;
    const current = videoFor(publicId);
    const category =
      category_id === undefined
        ? current.category
        : (CATEGORIES.find((item) => item.id === category_id) ?? null);
    if (category_id && !category) return fail(400, "CATEGORY_NOT_FOUND");

    return HttpResponse.json<Video>({ ...current, ...changes, category });
  }),

  http.put(`${env.API_URL}/videos/:publicId/publication`, ({ params }) => {
    const publicId = String(params.publicId);
    if (publicId.startsWith("missing-video")) {
      return fail(404, "VIDEO_NOT_FOUND");
    }
    if (publicId.startsWith("unpublishable-video")) {
      return fail(409, "VIDEO_NOT_PUBLISHABLE");
    }
    return HttpResponse.json<Video>({
      ...videoFor(publicId),
      category: CATEGORIES[0],
      published_at: PUBLISHED_AT,
    });
  }),

  http.delete(`${env.API_URL}/videos/:publicId/publication`, ({ params }) => {
    const publicId = String(params.publicId);
    if (publicId.startsWith("missing-video")) {
      return fail(404, "VIDEO_NOT_FOUND");
    }
    return HttpResponse.json<Video>({
      ...videoFor(publicId),
      category: CATEGORIES[0],
      published_at: null,
    });
  }),

  http.put(`${env.API_URL}/videos/:publicId/thumbnail`, ({ params }) => {
    const publicId = String(params.publicId);
    if (publicId.startsWith("missing-video")) {
      return fail(404, "VIDEO_NOT_FOUND");
    }
    if (publicId.startsWith("big-thumbnail")) {
      return fail(413, "THUMBNAIL_TOO_LARGE");
    }
    return HttpResponse.json<Video>({
      ...videoFor(publicId),
      thumbnail_url: `${MOCK_STORAGE_URL}/${publicId}/thumbnail-new.jpg`,
    });
  }),
];
