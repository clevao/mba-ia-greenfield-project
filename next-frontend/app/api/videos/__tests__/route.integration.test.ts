import { http, HttpResponse } from "msw";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { env } from "@/lib/env";
import { server } from "@/mocks/server";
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

const json = (body: unknown) =>
  new Request("http://localhost/api/videos", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });

let POST: (typeof import("@/app/api/videos/route"))["POST"];
beforeAll(async () => {
  ({ POST } = await import("@/app/api/videos/route"));
});

const draft = (filename: string) =>
  json({ filename, content_type: "video/mp4", size_bytes: 3 * 1024 * 1024 });

describe("POST /api/videos", () => {
  it("returns 201 with the draft and its part URLs, without tokens", async () => {
    const res = await POST(draft("ready-video.mp4"));
    const body = await res.json();

    expect(res.status).toBe(201);
    expect(body.public_id).toBe("ready-video");
    expect(body.part_size).toBe(1024 * 1024);
    expect(body.parts).toHaveLength(3);
    expect(JSON.stringify(body)).not.toMatch(/access-token|refresh-token/);
  });

  it.each([
    ["too-large.mp4", 413, "VIDEO_TOO_LARGE"],
    ["unsupported.mp4", 415, "UNSUPPORTED_VIDEO_FORMAT"],
  ])("passes the upstream error of %s through", async (name, status, code) => {
    const res = await POST(draft(name));

    expect(res.status).toBe(status);
    expect((await res.json()).error).toBe(code);
  });

  it("returns 401 without a session and makes no upstream call", async () => {
    let calls = 0;
    server.use(
      http.post(`${env.API_URL}/videos`, () => {
        calls++;
        return HttpResponse.json({}, { status: 201 });
      })
    );
    cookieJar.clear();

    const res = await POST(draft("ready-video.mp4"));

    expect(res.status).toBe(401);
    expect((await res.json()).error).toBe("UNAUTHORIZED");
    expect(calls).toBe(0);
  });

  it("renews an expired access token and retries with the new one", async () => {
    const seen: (string | null)[] = [];
    server.use(
      http.post(`${env.API_URL}/videos`, ({ request }) => {
        seen.push(request.headers.get("authorization"));
        return seen.length === 1
          ? new HttpResponse(null, { status: 401 })
          : HttpResponse.json({ public_id: "x" }, { status: 201 });
      }),
      http.post(`${env.API_URL}/auth/refresh`, () =>
        HttpResponse.json({ access_token: "renewed", refresh_token: "renewed-rt" })
      )
    );

    const res = await POST(draft("ready-video.mp4"));

    expect(res.status).toBe(201);
    expect(seen).toEqual(["Bearer access-token", "Bearer renewed"]);
  });
});
