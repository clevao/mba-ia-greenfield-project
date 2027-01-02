import { http, HttpResponse } from "msw";
import { beforeAll, describe, expect, it } from "vitest";

import { env } from "@/lib/env";
import { server } from "@/mocks/server";

// Imported late: the upstream client keeps the `fetch` MSW has patched.
let getWatchPage: (typeof import("@/lib/watch/public"))["getWatchPage"];
beforeAll(async () => {
  ({ getWatchPage } = await import("@/lib/watch/public"));
});

describe("getWatchPage", () => {
  it("returns the video with its suggestions", async () => {
    const result = await getWatchPage("unlisted-video");

    expect(result).toMatchObject({
      found: true,
      video: { public_id: "unlisted-video", title: "Unlisted video" },
    });
    expect(result.found && result.suggestions).toHaveLength(3);
  });

  it("sends no Authorization on either read", async () => {
    const tokens: (string | null)[] = [];
    const record = ({ request }: { request: Request }) => {
      tokens.push(request.headers.get("Authorization"));
      return undefined;
    };
    server.use(
      http.get(`${env.API_URL}/watch/:publicId`, record),
      http.get(`${env.API_URL}/watch/:publicId/suggestions`, record)
    );

    await getWatchPage("watch-video");

    expect(tokens).toEqual([null, null]);
  });

  it("tells a missing video apart", async () => {
    await expect(getWatchPage("missing-video")).resolves.toEqual({
      found: false,
    });
  });

  it("throws when the video cannot be read", async () => {
    await expect(getWatchPage("broken-video")).rejects.toThrow("500");
  });

  it("keeps the video when only the suggestions fail", async () => {
    await expect(getWatchPage("broken-suggestions")).resolves.toMatchObject({
      found: true,
      suggestions: [],
    });
  });

  it("keeps the video when the suggestions cannot be reached", async () => {
    server.use(
      http.get(`${env.API_URL}/watch/:publicId/suggestions`, () =>
        HttpResponse.error()
      )
    );

    await expect(getWatchPage("watch-video")).resolves.toMatchObject({
      found: true,
      suggestions: [],
    });
  });
});
