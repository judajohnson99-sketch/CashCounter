import { RATE_LIMITS } from "@/modules/auth/domain/policy";
import { passwordResetConfirmInput } from "@/modules/auth/domain/validation";
import { enforceRateLimit } from "@/modules/auth/rate-limit";
import { confirmPasswordReset } from "@/modules/auth/service";
import { clearSessionCookie } from "@/server/cookies";
import { defineRoute } from "@/server/route";

export const POST = defineRoute("public", async (ctx) => {
  await enforceRateLimit(ctx.deps.db, RATE_LIMITS.resetConfirmByIp, ctx.ip, ctx.deps.now());
  const input = await ctx.json(passwordResetConfirmInput);
  await confirmPasswordReset(ctx.deps, input);
  ctx.setCookies.push(clearSessionCookie());
  return { ok: true };
});
