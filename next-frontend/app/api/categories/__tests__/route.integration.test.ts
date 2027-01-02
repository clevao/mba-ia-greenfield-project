import { http, HttpResponse } from "msw";
import { beforeAll, describe, expect, it } from "vitest";

import { env } from "@/lib/env";
import { server } from "@/mocks/server";

// Imported late: the upstream client keeps the `fetch` MSW has patched.
let GET: (typeof import("@/app/api/categories/route"))["GET"];
beforeAll(async () => {
  ({ GET } = await import("@/app/api/categories/route"));
});

describe("GET /api/categories", () => {
  it("passes the categories through without a token", async () => {
    let authorization: string | null = "unset";
    server.use(
      http.get(`${env.API_URL}/categories`, ({ request }) => {
        authorization = request.headers.get("Authorization");
        return HttpResponse.json([{ id: "c1", name: "Música" }]);
      })
    );

    const res = await GET();

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual([{ id: "c1", name: "Música" }]);
    expect(authorization).toBeNull();
  });
});
