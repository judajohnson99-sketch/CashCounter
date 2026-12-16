import { RATE_LIMITS } from "@/modules/auth/domain/policy";
import { loginInput } from "@/modules/auth/domain/validation";
import { enforceRateLimit } from "@/modules/auth/rate-limit";
import { login, logout } from "@/modules/auth/service";
import { sessionCookie } from "@/server/cookies";
import { defineRoute } from "@/server/route";

export const POST = defineRoute("public", async (ctx) => {
  const now = ctx.deps.now();
  await enforceRateLimit(ctx.deps.db, RATE_LIMITS.loginByIp, ctx.ip, now);
  const input = await ctx.json(loginInput);
  await enforceRateLimit(ctx.deps.db, RATE_LIMITS.loginByEmail, input.email, now);
  const { user, session } = await login(ctx.deps, input);
  // Session fixation: drop any session the browser already carried.
  if (ctx.sessionToken) await logout(ctx.deps, ctx.sessionToken);
  ctx.setCookies.push(sessionCookie(session.token, session.expiresAt, ctx.deps.now()));
  return { user };
});
