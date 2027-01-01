import "server-only";

import { withRefresh } from "@/lib/auth/refresh";
import { getSession } from "@/lib/auth/session";

type UpstreamResult = {
  data?: unknown;
  error?: unknown;
  response: Response;
};

/**
 * Calls the upstream API on behalf of the signed-in user and hands its status
 * and body (success or error envelope) back to the browser unchanged.
 */
export async function forwardAsUser(
  call: (headers: { Authorization: string }) => Promise<UpstreamResult>
): Promise<Response> {
  const session = await getSession();

  if (!session.isLoggedIn) {
    return Response.json(
      { statusCode: 401, error: "UNAUTHORIZED", message: "Not signed in" },
      { status: 401 }
    );
  }

  return withRefresh(async () => {
    // Read inside the fetcher: the retry must use the renewed token.
    const { accessToken } = await getSession();
    const { data, error, response } = await call({
      Authorization: `Bearer ${accessToken}`,
    });

    if (response.status === 204) {
      return new Response(null, { status: 204 });
    }

    return Response.json(error ?? data, { status: response.status });
  });
}
