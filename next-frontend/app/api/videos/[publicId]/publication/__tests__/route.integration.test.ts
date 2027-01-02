import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { setSession } from "@/lib/auth/session";
import { cookieJar, TEST_SESSION } from "@/mocks/session-cookie";

vi.mock("next/headers", async () => {
  const { cookieStore } = await import("@/mocks/session-cookie");
  return { cookies: vi.fn().mockResolvedValue(cookieStore) };
});

beforeEach(async () => {
  cookieJar.clear();
  await setSession(TEST_SESSION);
});

// Imported late: the upstream client keeps the `fetch` MSW has patched.
let DELETE: (typeof import("@/app/api/videos/[publicId]/publication/route"))["DELETE"];
let PUT: (typeof import("@/app/api/videos/[publicId]/publication/route"))["PUT"];
beforeAll(async () => {
  ({ DELETE, PUT } = await import("@/app/api/videos/[publicId]/publication/route"));
});

const call = (handler: typeof PUT, publicId: string) =>
  handler(new Request("http://localhost"), {
    params: Promise.resolve({ publicId }),
  });

describe("/api/videos/{publicId}/publication", () => {
  it("publishes with PUT", async () => {
    const res = await call(PUT, "draft-video");

    expect(res.status).toBe(200);
    expect((await res.json()).published_at).not.toBeNull();
  });

  it("unpublishes with DELETE", async () => {
    const res = await call(DELETE, "published-video");

    expect(res.status).toBe(200);
    expect((await res.json()).published_at).toBeNull();
  });

  it("passes 409 VIDEO_NOT_PUBLISHABLE through", async () => {
    const res = await call(PUT, "unpublishable-video");

    expect(res.status).toBe(409);
    expect((await res.json()).error).toBe("VIDEO_NOT_PUBLISHABLE");
  });

  it("returns 401 without a session", async () => {
    cookieJar.clear();

    const res = await call(DELETE, "published-video");

    expect(res.status).toBe(401);
  });
});
