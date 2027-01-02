import { http, HttpResponse } from "msw";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { setSession } from "@/lib/auth/session";
import { env } from "@/lib/env";
import { server } from "@/mocks/server";
import { cookieJar, cookieStore, TEST_SESSION } from "@/mocks/session-cookie";

vi.mock("next/headers", async () => {
  const { cookieStore } = await import("@/mocks/session-cookie");
  return { cookies: vi.fn().mockResolvedValue(cookieStore) };
});

const UUID = /^[0-9a-f-]{36}$/;

let POST: (typeof import("@/app/api/watch/[publicId]/views/route"))["POST"];
beforeAll(async () => {
  ({ POST } = await import("@/app/api/watch/[publicId]/views/route"));
});

const viewers: (string | null)[] = [];
beforeEach(() => {
  cookieJar.clear();
  viewers.length = 0;
  server.use(
    http.post(`${env.API_URL}/watch/:publicId/views`, ({ request }) => {
      viewers.push(request.headers.get("X-Viewer-Id"));
      return undefined; // falls through to the shared handler
    })
  );
});

const call = (publicId = "watch-video") =>
  POST(
    new Request(`http://localhost/api/watch/${publicId}/views`, {
      method: "POST",
    }),
    { params: Promise.resolve({ publicId }) }
  );

describe("POST /api/watch/[publicId]/views", () => {
  it("creates an anonymous id for a new visitor and keeps using it", async () => {
    const set = vi.spyOn(cookieStore, "set");

    expect((await call()).status).toBe(204);
    expect((await call()).status).toBe(204);

    expect(set).toHaveBeenCalledTimes(1);
    expect(set).toHaveBeenCalledWith(
      "streamtube_viewer",
      expect.stringMatching(UUID),
      expect.objectContaining({
        httpOnly: true,
        sameSite: "lax",
        maxAge: 31536000,
      })
    );
    expect(viewers[0]).toMatch(UUID);
    expect(viewers[1]).toBe(viewers[0]);
    set.mockRestore();
  });

  it("replaces a cookie that is not a valid id", async () => {
    cookieJar.set("streamtube_viewer", "not valid!");

    await call();

    expect(viewers[0]).toMatch(UUID);
    expect(cookieJar.get("streamtube_viewer")).toBe(viewers[0]);
  });

  it("uses the account when signed in and creates no cookie", async () => {
    await setSession(TEST_SESSION);

    await call();

    expect(viewers).toEqual([TEST_SESSION.userId]);
    expect(cookieJar.has("streamtube_viewer")).toBe(false);
  });

  it("passes on a video that is not available", async () => {
    const res = await call("missing-video");

    expect(res.status).toBe(404);
    expect((await res.json()).error).toBe("VIDEO_NOT_FOUND");
  });

  it("passes on a refused identifier", async () => {
    server.use(
      http.post(`${env.API_URL}/watch/:publicId/views`, () =>
        HttpResponse.json({ error: "VALIDATION_ERROR" }, { status: 400 })
      )
    );

    const res = await call();

    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe("VALIDATION_ERROR");
  });
});
