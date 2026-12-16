import { RATE_LIMITS } from "@/modules/auth/domain/policy";
import { changePasswordInput } from "@/modules/auth/domain/validation";
import { enforceRateLimit } from "@/modules/auth/rate-limit";
import { changePassword } from "@/modules/auth/service";
import { sessionCookie } from "@/server/cookies";
import { defineRoute } from "@/server/route";

/** All sessions are revoked; this browser gets a fresh one. */
export const PATCH = defineRoute("user", async (ctx) => {
  const session = ctx.session!;
  await enforceRateLimit(ctx.deps.db, RATE_LIMITS.accountByUser, session.user.id, ctx.deps.now());
  const input = await ctx.json(changePasswordInput);
  const result = await changePassword(ctx.deps, session.user.id, input);
  ctx.setCookies.length = 0;
  ctx.setCookies.push(sessionCookie(result.session.token, result.session.expiresAt, ctx.deps.now()));
  return { user: result.user };
});
