import { http, HttpResponse } from "msw";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { setSession } from "@/lib/auth/session";
import { env } from "@/lib/env";
import { buildVideo } from "@/mocks/factories/videos";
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

// Imported late: the upstream client keeps the `fetch` MSW has patched.
let PUT: (typeof import("@/app/api/videos/[publicId]/thumbnail/route"))["PUT"];
beforeAll(async () => {
  ({ PUT } = await import("@/app/api/videos/[publicId]/thumbnail/route"));
});

const call = (publicId: string) => {
  const form = new FormData();
  form.append("file", new File(["image-bytes"], "cover.png", { type: "image/png" }));
  return PUT(
    new Request("http://localhost", { method: "PUT", body: form }),
    { params: Promise.resolve({ publicId }) }
  );
};

/** Records what reaches the upstream; the first `rejections` calls get a 401. */
const spyUpstream = (rejections = 0) => {
  const received: { name: string; content: string; token: string | null }[] = [];
  server.use(
    http.put(
      `${env.API_URL}/videos/:publicId/thumbnail`,
      async ({ request }) => {
        const file = (await request.formData()).get("file") as File;
        received.push({
          name: file.name,
          content: await file.text(),
          token: request.headers.get("Authorization"),
        });
        return received.length <= rejections
          ? HttpResponse.json({ error: "INVALID_TOKEN" }, { status: 401 })
          : HttpResponse.json(buildVideo());
      }
    )
  );
  return received;
};

describe("PUT /api/videos/{publicId}/thumbnail", () => {
  it("forwards the file in the `file` field", async () => {
    const received = spyUpstream();

    const res = await call("draft-video");

    expect(res.status).toBe(200);
    expect(received).toEqual([
      {
        name: "cover.png",
        content: "image-bytes",
        token: "Bearer access-token",
      },
    ]);
  });

  it("repeats the same body after renewing the session", async () => {
    const received = spyUpstream(1);

    const res = await call("draft-video");

    expect(res.status).toBe(200);
    expect(received.map((call) => call.content)).toEqual([
      "image-bytes",
      "image-bytes",
    ]);
    expect(received[1].token).toBe("Bearer new-fixture-access-token");
  });

  it("passes 413 THUMBNAIL_TOO_LARGE through", async () => {
    const res = await call("big-thumbnail-video");

    expect(res.status).toBe(413);
    expect((await res.json()).error).toBe("THUMBNAIL_TOO_LARGE");
  });
});
