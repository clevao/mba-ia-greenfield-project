import { forwardAsUser } from "@/lib/api/authenticated";
import type { UpdateVideoDto } from "@/lib/api/contracts";
import { upstream } from "@/lib/api/upstream";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ publicId: string }> }
) {
  const { publicId } = await params;

  return forwardAsUser((headers) =>
    upstream.GET("/videos/{publicId}", {
      params: { path: { publicId } },
      headers,
    })
  );
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ publicId: string }> }
) {
  const { publicId } = await params;
  // Read once, so that the retry after a renewal sends the same body.
  const body = (await request.json()) as UpdateVideoDto;

  return forwardAsUser((headers) =>
    upstream.PATCH("/videos/{publicId}", {
      params: { path: { publicId } },
      body,
      headers,
    })
  );
}
