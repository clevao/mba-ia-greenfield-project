import { delay, http, HttpResponse } from "msw";
import { vi, describe, it, expect, beforeEach } from "vitest";

import { server } from "@/mocks/server";

// Cookie store per request: concurrent requests run in separate stores, so two
// users (or two requests of one user) never see each other's cookie writes.
const { requestCookies } = await vi.hoisted(async () => {
  const { AsyncLocalStorage } = await import("node:async_hooks");
  return { requestCookies: new AsyncLocalStorage<Map<string, string>>() };
});
const cookieMap = new Map<string, string>();

vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => {
    const store = requestCookies.getStore() ?? cookieMap;
    return {
      get: (name: string) =>
        store.has(name) ? { name, value: store.get(name)! } : undefined,
      set: (name: string, value: string) => { store.set(name, value); },
      delete: (name: string) => { store.delete(name); },
    };
  }),
}));

const { withRefresh } = await import("@/lib/auth/refresh");
const { setSession, getSession } = await import("@/lib/auth/session");
const { env } = await import("@/lib/env");

const UPSTREAM_URL = `${env.API_URL}/protected-resource`;

const SEED_SESSION = {
  accessToken: "old-access-token",
  refreshToken: "old-refresh-token",
  userId: "user-1",
  email: "alice@example.com",
  channelSlug: "alice",
};

// Keeps the renewal in flight long enough for the concurrent request to reach it.
const REFRESH_LATENCY_MS = 200;

/** Accepts only access tokens issued by a refresh. */
const protectedByToken = () =>
  http.get(UPSTREAM_URL, ({ request }) =>
    request.headers.get("Authorization")?.startsWith("Bearer new-at")
      ? HttpResponse.json({ ok: true })
      : new HttpResponse(null, { status: 401 })
  );

/** What a BFF route handler does: reads the token from its own session. */
const fetchWithSessionToken = async () => {
  const { accessToken } = await getSession();
  return fetch(UPSTREAM_URL, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
};

beforeEach(async () => {
  cookieMap.clear();
  await setSession(SEED_SESSION);
});

describe("withRefresh", () => {
  it("passes through a non-401 response without refreshing", async () => {
    let refreshCalls = 0;
    server.use(
      http.get(UPSTREAM_URL, () => HttpResponse.json({ ok: true })),
      http.post(`${env.API_URL}/auth/refresh`, () => {
        refreshCalls++;
        return HttpResponse.json({ access_token: "new-at", refresh_token: "new-rt" });
      })
    );

    const res = await withRefresh(() => fetch(UPSTREAM_URL));
    expect(res.status).toBe(200);
    expect(refreshCalls).toBe(0);
  });

  it("refreshes and retries on 401 — updates the session with new tokens", async () => {
    let callCount = 0;
    server.use(
      http.get(UPSTREAM_URL, () => {
        callCount++;
        // First call → 401; subsequent → 200 (simulating successful retry after refresh)
        return callCount === 1
          ? new HttpResponse(null, { status: 401 })
          : HttpResponse.json({ data: "protected" });
      }),
      http.post(`${env.API_URL}/auth/refresh`, () =>
        HttpResponse.json({ access_token: "refreshed-at", refresh_token: "refreshed-rt" })
      )
    );

    const res = await withRefresh(() => fetch(UPSTREAM_URL));
    expect(res.status).toBe(200);

    const session = await getSession();
    expect(session.accessToken).toBe("refreshed-at");
    expect(session.refreshToken).toBe("refreshed-rt");
  });

  it("single-flight: two concurrent 401s trigger exactly one refresh", async () => {
    let refreshCalls = 0;
    server.use(
      http.get(UPSTREAM_URL, () => new HttpResponse(null, { status: 401 })),
      http.post(`${env.API_URL}/auth/refresh`, async () => {
        refreshCalls++;
        await delay(REFRESH_LATENCY_MS);
        return HttpResponse.json({ access_token: "new-at", refresh_token: "new-rt" });
      })
    );

    await Promise.all([
      withRefresh(() => fetch(UPSTREAM_URL)),
      withRefresh(() => fetch(UPSTREAM_URL)),
    ]);

    expect(refreshCalls).toBe(1);
  });

  it("destroys the session and returns 401 when refresh itself fails", async () => {
    server.use(
      http.get(UPSTREAM_URL, () => new HttpResponse(null, { status: 401 })),
      http.post(`${env.API_URL}/auth/refresh`, () =>
        new HttpResponse(null, { status: 401 })
      )
    );

    const res = await withRefresh(() => fetch(UPSTREAM_URL));
    expect(res.status).toBe(401);

    const session = await getSession();
    expect(session.isLoggedIn).toBeFalsy();
  });

  it("two concurrent requests of one user both retry with the new token", async () => {
    let refreshCalls = 0;
    server.use(
      protectedByToken(),
      http.post(`${env.API_URL}/auth/refresh`, async () => {
        refreshCalls++;
        await delay(REFRESH_LATENCY_MS);
        return HttpResponse.json({ access_token: "new-at", refresh_token: "new-rt" });
      })
    );
    const first = new Map(cookieMap);
    const second = new Map(cookieMap);

    const responses = await Promise.all([
      requestCookies.run(first, () => withRefresh(fetchWithSessionToken)),
      requestCookies.run(second, () => withRefresh(fetchWithSessionToken)),
    ]);

    expect(responses.map((res) => res.status)).toEqual([200, 200]);
    expect(refreshCalls).toBe(1);
    for (const store of [first, second]) {
      const session = await requestCookies.run(store, () => getSession());
      expect(session.refreshToken).toBe("new-rt");
    }
  });

  it("concurrent users each refresh their own session", async () => {
    server.use(
      protectedByToken(),
      http.post(`${env.API_URL}/auth/refresh`, async ({ request }) => {
        const { refresh_token } = (await request.json()) as { refresh_token: string };
        await delay(REFRESH_LATENCY_MS);
        return HttpResponse.json({
          access_token: `new-at:${refresh_token}`,
          refresh_token: `new-rt:${refresh_token}`,
        });
      })
    );
    const alice = new Map(cookieMap);
    const bob = new Map<string, string>();
    await requestCookies.run(bob, () =>
      setSession({
        accessToken: "bob-access-token",
        refreshToken: "bob-refresh-token",
        userId: "user-2",
        email: "bob@example.com",
        channelSlug: "bob",
      })
    );

    const responses = await Promise.all([
      requestCookies.run(alice, () => withRefresh(fetchWithSessionToken)),
      requestCookies.run(bob, () => withRefresh(fetchWithSessionToken)),
    ]);

    expect(responses.map((res) => res.status)).toEqual([200, 200]);
    const aliceSession = await requestCookies.run(alice, () => getSession());
    const bobSession = await requestCookies.run(bob, () => getSession());
    expect(aliceSession.refreshToken).toBe("new-rt:old-refresh-token");
    expect(bobSession.refreshToken).toBe("new-rt:bob-refresh-token");
    expect(bobSession.userId).toBe("user-2");
  });
});
