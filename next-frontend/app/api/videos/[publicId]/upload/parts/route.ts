import { forwardAsUser } from "@/lib/api/authenticated";
import { upstream } from "@/lib/api/upstream";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ publicId: string }> }
) {
  const { publicId } = await params;

  return forwardAsUser((headers) =>
    upstream.GET("/videos/{publicId}/upload/parts", {
      params: { path: { publicId } },
      headers,
    })
  );
}
