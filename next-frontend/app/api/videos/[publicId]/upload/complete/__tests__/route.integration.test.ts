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
const json = (body: unknown) =>
  new Request("http://localhost/api/videos", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });

let POST: (typeof import("@/app/api/videos/[publicId]/upload/complete/route"))["POST"];
beforeAll(async () => {
  ({ POST } = await import("@/app/api/videos/[publicId]/upload/complete/route"));
});

const body = { parts: [{ part_number: 1, etag: '"etag-1"' }] };

describe("POST /api/videos/{publicId}/upload/complete", () => {
  it("returns 202 with the public id and status", async () => {
    const res = await POST(json(body), context("ready-video"));

    expect(res.status).toBe(202);
    expect(await res.json()).toEqual({ public_id: "ready-video", status: "processing" });
  });

  it.each([
    ["not-uploading", "INVALID_UPLOAD_STATE"],
    ["incomplete-video", "UPLOAD_INCOMPLETE"],
  ])("passes the 409 of %s through", async (publicId, code) => {
    const res = await POST(json(body), context(publicId));

    expect(res.status).toBe(409);
    expect((await res.json()).error).toBe(code);
  });
});
