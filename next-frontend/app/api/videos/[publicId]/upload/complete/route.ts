import { forwardAsUser } from "@/lib/api/authenticated";
import type { CompleteUploadDto } from "@/lib/api/contracts";
import { upstream } from "@/lib/api/upstream";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ publicId: string }> }
) {
  const { publicId } = await params;
  const body = (await request.json().catch(() => ({}))) as CompleteUploadDto;

  return forwardAsUser((headers) =>
    upstream.POST("/videos/{publicId}/upload/complete", {
      params: { path: { publicId } },
      body,
      headers,
    })
  );
}
