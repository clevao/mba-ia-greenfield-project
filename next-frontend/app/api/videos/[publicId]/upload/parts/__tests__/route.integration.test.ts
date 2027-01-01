import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { cookieJar, TEST_SESSION } from "@/mocks/session-cookie";

vi.mock("next/headers", async () => {
  const { cookieStore } = await import("@/mocks/session-cookie");
  return { cookies: vi.fn().mockResolvedValue(cookieStore) };
});

beforeEach(async () => {
  cookieJar.clear();
  const { setSession } = await import("@/lib/auth/session");
  await setSession(TEST_SESSION);
});

const context = (publicId: string) => ({ params: Promise.resolve({ publicId }) });

let GET: (typeof import("@/app/api/videos/[publicId]/upload/parts/route"))["GET"];
beforeAll(async () => {
  ({ GET } = await import("@/app/api/videos/[publicId]/upload/parts/route"));
});

const call = (publicId: string) =>
  GET(new Request("http://localhost"), context(publicId));

describe("GET /api/videos/{publicId}/upload/parts", () => {
  it("returns 200 with the stored parts", async () => {
    const res = await call("resume-video");

    expect(res.status).toBe(200);
    expect((await res.json()).parts).toEqual([
      { part_number: 1, etag: '"etag-1"', size_bytes: 1024 * 1024 },
    ]);
  });

  it.each([
    ["missing-video", 404, "VIDEO_NOT_FOUND"],
    ["not-uploading", 409, "INVALID_UPLOAD_STATE"],
  ])("passes the error of %s through", async (publicId, status, code) => {
    const res = await call(publicId);

    expect(res.status).toBe(status);
    expect((await res.json()).error).toBe(code);
  });
});
