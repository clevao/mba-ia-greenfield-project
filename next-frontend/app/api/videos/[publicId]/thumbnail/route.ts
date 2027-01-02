import { forwardAsUser } from "@/lib/api/authenticated";
import { upstream } from "@/lib/api/upstream";

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ publicId: string }> }
) {
  const { publicId } = await params;
  // Read whole before calling upstream: the retry after a renewal sends it again.
  const received = await request.formData().catch(() => null);
  const file = received?.get("file");
  const body = new FormData();
  if (file && typeof file !== "string") body.append("file", file, file.name);

  return forwardAsUser((headers) =>
    upstream.PUT("/videos/{publicId}/thumbnail", {
      params: { path: { publicId } },
      // The contract types the binary field as a string; FormData goes as is.
      body: body as unknown as { file: string },
      headers,
    })
  );
}
