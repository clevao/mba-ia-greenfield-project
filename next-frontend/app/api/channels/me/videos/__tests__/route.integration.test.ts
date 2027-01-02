import { http, HttpResponse } from "msw";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { setSession } from "@/lib/auth/session";
import { env } from "@/lib/env";
import { server } from "@/mocks/server";
import { cookieJar, TEST_SESSION } from "@/mocks/session-cookie";

vi.mock("next/headers", async () => {
  const { cookieStore } = await import("@/mocks/session-cookie");
  return { cookies: vi.fn().mockResolvedValue(cookieStore) };
});

beforeEach(async () => {
  cookieJar.clear();
  await setSession(TEST_SESSION);
});

let GET: (typeof import("@/app/api/channels/me/videos/route"))["GET"];
beforeAll(async () => {
  ({ GET } = await import("@/app/api/channels/me/videos/route"));
});

const call = (query = "") =>
  GET(new Request(`http://localhost/api/channels/me/videos${query}`));

describe("GET /api/channels/me/videos", () => {
  it("passes the page on and returns the page envelope", async () => {
    const res = await call("?page=2");
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body).toMatchObject({ page: 2, limit: 20, total: 24 });
    expect(body.items).toHaveLength(4);
  });

  it("sends no query of its own", async () => {
    let search = "unset";
    server.use(
      http.get(`${env.API_URL}/channels/me/videos`, ({ request }) => {
        search = new URL(request.url).search;
        return HttpResponse.json({ items: [], page: 1, limit: 20, total: 0 });
      })
    );

    await call();

    expect(search).toBe("");
  });

  it("renews the session after a 401 and repeats the call", async () => {
    const tokens: (string | null)[] = [];
    server.use(
      http.get(`${env.API_URL}/channels/me/videos`, ({ request }) => {
        tokens.push(request.headers.get("Authorization"));
        return tokens.length === 1
          ? HttpResponse.json({ error: "INVALID_TOKEN" }, { status: 401 })
          : HttpResponse.json({ items: [], page: 1, limit: 20, total: 0 });
      })
    );

    const res = await call();

    expect(res.status).toBe(200);
    expect(tokens).toEqual([
      "Bearer access-token",
      "Bearer new-fixture-access-token",
    ]);
  });

  it("returns 401 without a session", async () => {
    cookieJar.clear();

    const res = await call();

    expect(res.status).toBe(401);
    expect((await res.json()).error).toBe("UNAUTHORIZED");
  });
});
