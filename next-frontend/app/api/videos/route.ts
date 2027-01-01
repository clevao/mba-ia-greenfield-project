import { forwardAsUser } from "@/lib/api/authenticated";
import type { CreateVideoDto } from "@/lib/api/contracts";
import { upstream } from "@/lib/api/upstream";

export async function POST(request: Request) {
  // An unreadable body is forwarded empty so that the API answers with its 400.
  const body = (await request.json().catch(() => ({}))) as CreateVideoDto;

  return forwardAsUser((headers) =>
    upstream.POST("/videos", { body, headers })
  );
}
