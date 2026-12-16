import { logout } from "@/modules/auth/service";
import { clearSessionCookie } from "@/server/cookies";
import { defineRoute } from "@/server/route";

/** Public so a stale cookie can always be cleared; deletes the session server-side when present. */
export const POST = defineRoute("public", async (ctx) => {
  if (ctx.sessionToken) await logout(ctx.deps, ctx.sessionToken);
  ctx.setCookies.push(clearSessionCookie());
  return { ok: true };
});
