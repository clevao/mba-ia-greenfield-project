import { http, HttpResponse } from "msw";
import { beforeAll, describe, expect, it } from "vitest";

import { env } from "@/lib/env";
import { server } from "@/mocks/server";

// Imported late: the upstream client keeps the `fetch` MSW has patched.
let getPublicChannel: (typeof import("@/lib/channels/public"))["getPublicChannel"];
beforeAll(async () => {
  ({ getPublicChannel } = await import("@/lib/channels/public"));
});

describe("getPublicChannel", () => {
  it("returns the channel with the requested page of videos", async () => {
    const result = await getPublicChannel("mock_channel", 2);

    expect(result).toMatchObject({
      found: true,
      channel: { nickname: "mock_channel", name: "Mock Channel" },
      videos: { page: 2, total: 24 },
    });
  });

  it("sends no Authorization on either read", async () => {
    const tokens: (string | null)[] = [];
    const record = ({ request }: { request: Request }) => {
      tokens.push(request.headers.get("Authorization"));
      return undefined;
    };
    server.use(
      http.get(`${env.API_URL}/channels/:nickname`, record),
      http.get(`${env.API_URL}/channels/:nickname/videos`, record)
    );

    await getPublicChannel("mock_channel", 1);

    expect(tokens).toEqual([null, null]);
  });

  it("tells a missing channel apart", async () => {
    await expect(getPublicChannel("missing_channel", 1)).resolves.toEqual({
      found: false,
    });
  });

  it("throws on an upstream failure", async () => {
    server.use(
      http.get(`${env.API_URL}/channels/:nickname`, () =>
        HttpResponse.json({ error: "INTERNAL_ERROR" }, { status: 500 })
      )
    );

    await expect(getPublicChannel("mock_channel", 1)).rejects.toThrow("500");
  });
});
