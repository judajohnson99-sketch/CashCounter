import "server-only";
import { cookies } from "next/headers";
import { validateSession, type PublicUser } from "@/modules/auth/service";
import { sessionCookieName } from "./cookies";
import { defaultDeps } from "./route";

/**
 * For server components: the signed-in user or null. Does not renew the session,
 * because server components cannot re-send the cookie; API calls renew it.
 */
export async function getCurrentUser(): Promise<PublicUser | null> {
  const token = (await cookies()).get(sessionCookieName())?.value;
  if (!token) return null;
  const session = await validateSession(defaultDeps(), token, { renew: false });
  return session?.user ?? null;
}
