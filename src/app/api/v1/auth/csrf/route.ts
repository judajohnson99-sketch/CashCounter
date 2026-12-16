import { generateToken } from "@/modules/auth/domain/tokens";
import { csrfCookie, csrfCookieName } from "@/server/cookies";
import { defineRoute } from "@/server/route";

/** Issues (or re-issues) the double-submit CSRF token. Public. */
export const GET = defineRoute("public", async (ctx) => {
  const existing = ctx.cookies[csrfCookieName()];
  const token = existing && existing.length >= 32 ? existing : generateToken();
  ctx.setCookies.push(csrfCookie(token));
  return { csrfToken: token };
});
