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

let POST: (typeof import("@/app/api/videos/[publicId]/upload/part-urls/route"))["POST"];
beforeAll(async () => {
  ({ POST } = await import("@/app/api/videos/[publicId]/upload/part-urls/route"));
});

describe("POST /api/videos/{publicId}/upload/part-urls", () => {
  it("returns 200 with one URL per requested part", async () => {
    const res = await POST(json({ part_numbers: [2, 3] }), context("ready-video"));
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.parts.map((p: { part_number: number }) => p.part_number)).toEqual([2, 3]);
    expect(body.expires_at).toBeDefined();
  });

  it.each([
    ["ready-video", [], 400, "VALIDATION_ERROR"],
    ["not-uploading", [1], 409, "INVALID_UPLOAD_STATE"],
  ])("passes the error of %s through", async (publicId, numbers, status, code) => {
    const res = await POST(json({ part_numbers: numbers }), context(publicId));

    expect(res.status).toBe(status);
    expect((await res.json()).error).toBe(code);
  });
});
