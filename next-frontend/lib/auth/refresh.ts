import { env } from "@/lib/env";

import { destroySession, getSession, setSession } from "./session";

interface Tokens {
  accessToken: string;
  refreshToken: string;
}

// In-flight renewals keyed by refresh token: only requests holding the same
// token share one. The result is the tokens, not a side effect, because each
// request has to write them to its own cookie.
const pendingRefreshes = new Map<string, Promise<Tokens | null>>();

async function requestTokens(refreshToken: string): Promise<Tokens | null> {
  const res = await fetch(`${env.API_URL}/auth/refresh`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refresh_token: refreshToken }),
  });

  if (!res.ok) {
    return null;
  }

  const data = (await res.json()) as {
    access_token?: string;
    refresh_token?: string;
  };

  if (!data.access_token || !data.refresh_token) {
    return null;
  }

  return {
    accessToken: data.access_token,
    refreshToken: data.refresh_token,
  };
}

function requestTokensOnce(refreshToken: string): Promise<Tokens | null> {
  let pending = pendingRefreshes.get(refreshToken);
  if (!pending) {
    pending = requestTokens(refreshToken).finally(() => {
      pendingRefreshes.delete(refreshToken);
    });
    pendingRefreshes.set(refreshToken, pending);
  }
  return pending;
}

async function refreshSession(
  session: Awaited<ReturnType<typeof getSession>>
): Promise<boolean> {
  const tokens = await requestTokensOnce(session.refreshToken);

  if (!tokens) {
    await destroySession();
    return false;
  }

  await setSession({
    ...tokens,
    userId: session.userId,
    email: session.email,
    channelSlug: session.channelSlug,
  });

  return true;
}

export async function withRefresh(
  fetcher: () => Promise<Response>
): Promise<Response> {
  // Read before the call so that, on a 401, the lookup of an in-flight renewal
  // is immediate instead of waiting for the cookie to be decrypted.
  const session = await getSession();
  const response = await fetcher();

  if (response.status !== 401) {
    return response;
  }

  const refreshed = await refreshSession(session);

  if (!refreshed) {
    return new Response(
      JSON.stringify({
        statusCode: 401,
        error: "UNAUTHORIZED",
        message: "Session expired",
      }),
      { status: 401, headers: { "Content-Type": "application/json" } }
    );
  }

  return fetcher();
}
