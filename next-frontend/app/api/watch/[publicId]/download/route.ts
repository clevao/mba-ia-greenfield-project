import { upstream } from "@/lib/api/upstream";

const redirect = (location: string) =>
  new Response(null, { status: 302, headers: { Location: location } });

/** A fresh signed URL on each access; any failure goes back to the page (TD-03). */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ publicId: string }> }
) {
  const { publicId } = await params;
  const page = `/v/${encodeURIComponent(publicId)}`;

  try {
    const { data } = await upstream.GET("/watch/{publicId}/download", {
      params: { path: { publicId } },
      cache: "no-store",
    });
    return redirect(data?.url ?? page);
  } catch {
    return redirect(page);
  }
}
