import { forwardAsUser } from "@/lib/api/authenticated";
import { upstream } from "@/lib/api/upstream";

type Context = { params: Promise<{ publicId: string }> };

export async function PUT(_request: Request, { params }: Context) {
  const { publicId } = await params;

  return forwardAsUser((headers) =>
    upstream.PUT("/videos/{publicId}/publication", {
      params: { path: { publicId } },
      headers,
    })
  );
}

export async function DELETE(_request: Request, { params }: Context) {
  const { publicId } = await params;

  return forwardAsUser((headers) =>
    upstream.DELETE("/videos/{publicId}/publication", {
      params: { path: { publicId } },
      headers,
    })
  );
}
