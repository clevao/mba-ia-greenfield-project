import { forwardAsUser } from "@/lib/api/authenticated";
import { upstream } from "@/lib/api/upstream";

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ publicId: string }> }
) {
  const { publicId } = await params;

  return forwardAsUser((headers) =>
    upstream.DELETE("/videos/{publicId}/upload", {
      params: { path: { publicId } },
      headers,
    })
  );
}
