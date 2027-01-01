import { http, HttpResponse } from "msw";

import { buildVideo } from "@/mocks/factories/videos";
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
 */

type Create = paths["/videos"]["post"];
type Parts = paths["/videos/{publicId}/upload/parts"]["get"];
type PartUrls = paths["/videos/{publicId}/upload/part-urls"]["post"];
type Complete = paths["/videos/{publicId}/upload/complete"]["post"];
type Envelope =
  Create["responses"][400]["content"]["application/json"];

export const MOCK_PART_SIZE = 1024 * 1024;
export const MOCK_STORAGE_URL = "http://storage.test";
const EXPIRES_AT = "2099-01-01T00:00:00.000Z";

const reads = new Map<string, number>();

// Typed as a plain Response so the error branch fits handlers of any success shape.
const fail = (statusCode: number, error: string): Response => {
  const body: Envelope = { statusCode, error, message: error };
  return Response.json(body, { status: statusCode });
};

const partUrl = (publicId: string, partNumber: number) => ({
  part_number: partNumber,
  url: `${MOCK_STORAGE_URL}/${publicId}/${partNumber}`,
});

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

    const count = (reads.get(publicId) ?? 0) + 1;
    reads.set(publicId, count);
    const base = { public_id: publicId, title: publicId };

    if (publicId.startsWith("failed-video")) {
      return HttpResponse.json(
        buildVideo({ ...base, status: "failed", failure_reason: "Unreadable video stream" })
      );
    }
    if (publicId.startsWith("ready-video") && count > 1) {
      return HttpResponse.json(
        buildVideo({
          ...base,
          status: "ready",
          duration_seconds: 65,
          width: 1920,
          height: 1080,
          thumbnail_url: `${MOCK_STORAGE_URL}/${publicId}/thumbnail.jpg`,
        })
      );
    }
    return HttpResponse.json(buildVideo(base));
  }),
];
