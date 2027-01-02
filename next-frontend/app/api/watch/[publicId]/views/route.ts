import { cookies } from "next/headers";

import { upstream } from "@/lib/api/upstream";
import { getSession } from "@/lib/auth/session";
import { env } from "@/lib/env";

const VIEWER_COOKIE = "streamtube_viewer";
const VIEWER_ID = /^[A-Za-z0-9-]{1,64}$/;
const ONE_YEAR = 60 * 60 * 24 * 365;

/** The account when signed in, otherwise an anonymous id kept in a cookie (TD-02). */
async function viewerId(): Promise<string> {
  const session = await getSession();
  if (session.isLoggedIn) return session.userId;

  const store = await cookies();
  const known = store.get(VIEWER_COOKIE)?.value;
  if (known && VIEWER_ID.test(known)) return known;

  const id = crypto.randomUUID();
  store.set(VIEWER_COOKIE, id, {
    httpOnly: true,
    sameSite: "lax",
    secure: env.NODE_ENV === "production",
    maxAge: ONE_YEAR,
    path: "/",
  });
  return id;
}

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ publicId: string }> }
) {
  const { publicId } = await params;
  const { error, response } = await upstream.POST("/watch/{publicId}/views", {
    params: {
      path: { publicId },
      header: { "X-Viewer-Id": await viewerId() },
    },
  });

  if (response.status === 204) return new Response(null, { status: 204 });

  return Response.json(error, { status: response.status });
}
