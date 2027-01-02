import { redirect } from "next/navigation";

import { loginPath } from "@/lib/auth/return-to";
import { getSession } from "@/lib/auth/session";

/** Guard for a protected segment; `path` is where the login sends the user back. */
export async function requireSession(path: string) {
  const session = await getSession();
  if (!session.isLoggedIn) {
    redirect(loginPath(path));
  }
  return session;
}
