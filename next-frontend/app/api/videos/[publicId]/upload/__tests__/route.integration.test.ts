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

let DELETE: (typeof import("@/app/api/videos/[publicId]/upload/route"))["DELETE"];
beforeAll(async () => {
  ({ DELETE } = await import("@/app/api/videos/[publicId]/upload/route"));
});

const call = (publicId: string) =>
  DELETE(new Request("http://localhost", { method: "DELETE" }), context(publicId));

describe("DELETE /api/videos/{publicId}/upload", () => {
  it("returns 204 with no body", async () => {
    const res = await call("ready-video");

    expect(res.status).toBe(204);
    expect(await res.text()).toBe("");
  });

  it("passes the 409 through", async () => {
    const res = await call("not-uploading");

    expect(res.status).toBe(409);
    expect((await res.json()).error).toBe("INVALID_UPLOAD_STATE");
  });
});
