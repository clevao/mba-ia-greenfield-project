import { forwardAsUser } from "@/lib/api/authenticated";
import { upstream } from "@/lib/api/upstream";

export async function GET(request: Request) {
  const received = new URL(request.url).searchParams;
  // Only what was sent goes on: the upstream owns the defaults and the limits.
  const query = Object.fromEntries(
    ["page", "limit"]
      .filter((name) => received.has(name))
      .map((name) => [name, received.get(name)])
  );

  return forwardAsUser((headers) =>
    upstream.GET("/channels/me/videos", {
      params: { query: query as unknown as { page: number; limit: number } },
      headers,
    })
  );
}
