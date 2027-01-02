import { http, HttpResponse } from "msw";
import { beforeAll, describe, expect, it } from "vitest";

import { env } from "@/lib/env";
import { server } from "@/mocks/server";

let GET: (typeof import("@/app/api/watch/[publicId]/download/route"))["GET"];
beforeAll(async () => {
  ({ GET } = await import("@/app/api/watch/[publicId]/download/route"));
});

const call = (publicId: string) =>
  GET(new Request(`http://localhost/api/watch/${publicId}/download`), {
    params: Promise.resolve({ publicId }),
  });

describe("GET /api/watch/[publicId]/download", () => {
  it("redirects to the signed URL", async () => {
    const res = await call("watch-video");

    expect(res.status).toBe(302);
    expect(res.headers.get("Location")).toBe(
      "http://storage.test/watch/watch-video/download"
    );
  });

  it.each(["missing-video", "broken-video"])(
    "goes back to the page when the API refuses (%s)",
    async (publicId) => {
      const res = await call(publicId);

      expect(res.status).toBe(302);
      expect(res.headers.get("Location")).toBe(`/v/${publicId}`);
    }
  );

  it("goes back to the page when the API cannot be reached", async () => {
    server.use(
      http.get(`${env.API_URL}/watch/:publicId/download`, () =>
        HttpResponse.error()
      )
    );

    const res = await call("watch-video");

    expect(res.headers.get("Location")).toBe("/v/watch-video");
  });
});
