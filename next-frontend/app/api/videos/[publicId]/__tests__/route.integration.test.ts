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

let GET: (typeof import("@/app/api/videos/[publicId]/route"))["GET"];
beforeAll(async () => {
  ({ GET } = await import("@/app/api/videos/[publicId]/route"));
});

const call = (publicId: string) =>
  GET(new Request("http://localhost"), context(publicId));

describe("GET /api/videos/{publicId}", () => {
  it("returns 200 with the video", async () => {
    const res = await call("failed-video");

    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({
      public_id: "failed-video",
      status: "failed",
      failure_reason: "Unreadable video stream",
    });
  });

  it("returns 404 for a video the user does not own", async () => {
    const res = await call("missing-video");

    expect(res.status).toBe(404);
    expect((await res.json()).error).toBe("VIDEO_NOT_FOUND");
  });
});
