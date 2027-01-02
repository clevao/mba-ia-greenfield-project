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
let PATCH: (typeof import("@/app/api/videos/[publicId]/route"))["PATCH"];
beforeAll(async () => {
  ({ GET, PATCH } = await import("@/app/api/videos/[publicId]/route"));
});

const patch = (publicId: string, body: object) =>
  PATCH(
    new Request("http://localhost", {
      method: "PATCH",
      body: JSON.stringify(body),
    }),
    context(publicId)
  );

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

describe("PATCH /api/videos/{publicId}", () => {
  it("sends the changes and returns the updated video", async () => {
    const res = await patch("draft-video", {
      title: "New title",
      visibility: "unlisted",
    });

    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({
      title: "New title",
      visibility: "unlisted",
    });
  });

  it.each([
    ["missing-video", {}, 404, "VIDEO_NOT_FOUND"],
    ["draft-video", { category_id: "unknown" }, 400, "CATEGORY_NOT_FOUND"],
  ])("passes the error of %s through", async (id, body, status, code) => {
    const res = await patch(id, body);

    expect(res.status).toBe(status);
    expect((await res.json()).error).toBe(code);
  });

  it("returns 401 without a session", async () => {
    cookieJar.clear();

    const res = await patch("draft-video", { title: "x" });

    expect(res.status).toBe(401);
    expect((await res.json()).error).toBe("UNAUTHORIZED");
  });
});
