import { forwardAsUser } from "@/lib/api/authenticated";
import type { PartUrlsDto } from "@/lib/api/contracts";
import { upstream } from "@/lib/api/upstream";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ publicId: string }> }
) {
  const { publicId } = await params;
  const body = (await request.json().catch(() => ({}))) as PartUrlsDto;

  return forwardAsUser((headers) =>
    upstream.POST("/videos/{publicId}/upload/part-urls", {
      params: { path: { publicId } },
      body,
      headers,
    })
  );
}
