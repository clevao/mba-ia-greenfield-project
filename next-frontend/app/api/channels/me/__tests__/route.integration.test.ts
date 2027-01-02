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

let GET: (typeof import("@/app/api/channels/me/route"))["GET"];
let PATCH: (typeof import("@/app/api/channels/me/route"))["PATCH"];
beforeAll(async () => {
  ({ GET, PATCH } = await import("@/app/api/channels/me/route"));
});

const patch = (body: object) =>
  PATCH(
    new Request("http://localhost", {
      method: "PATCH",
      body: JSON.stringify(body),
    })
  );

describe("/api/channels/me", () => {
  it("returns the own channel", async () => {
    const res = await GET();

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      name: "Mock Channel",
      nickname: "mock_channel",
      description: "Videos about mocking",
    });
  });

  it("saves the changes", async () => {
    const res = await patch({ name: "Renamed" });

    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ name: "Renamed" });
  });

  it("passes 409 NICKNAME_ALREADY_EXISTS through", async () => {
    const res = await patch({ nickname: "taken_handle" });

    expect(res.status).toBe(409);
    expect((await res.json()).error).toBe("NICKNAME_ALREADY_EXISTS");
  });

  it("passes 400 VALIDATION_ERROR through", async () => {
    server.use(
      http.patch(`${env.API_URL}/channels/me`, () =>
        HttpResponse.json({ error: "VALIDATION_ERROR" }, { status: 400 })
      )
    );

    const res = await patch({ nickname: "me" });

    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe("VALIDATION_ERROR");
  });
});
