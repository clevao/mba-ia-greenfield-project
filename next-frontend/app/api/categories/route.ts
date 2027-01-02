import { upstream } from "@/lib/api/upstream";

export async function GET() {
  const { data, error, response } = await upstream.GET("/categories");

  return Response.json(error ?? data, { status: response.status });
}
