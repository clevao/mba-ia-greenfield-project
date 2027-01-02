import { forwardAsUser } from "@/lib/api/authenticated";
import type { UpdateChannelDto } from "@/lib/api/contracts";
import { upstream } from "@/lib/api/upstream";

export async function GET() {
  return forwardAsUser((headers) =>
    upstream.GET("/channels/me", { headers })
  );
}

export async function PATCH(request: Request) {
  // Read once, so that the retry after a renewal sends the same body.
  const body = (await request.json()) as UpdateChannelDto;

  return forwardAsUser((headers) =>
    upstream.PATCH("/channels/me", { body, headers })
  );
}
