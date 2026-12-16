import { RATE_LIMITS } from "@/modules/auth/domain/policy";
import { passwordResetRequestInput } from "@/modules/auth/domain/validation";
import { enforceRateLimit } from "@/modules/auth/rate-limit";
import { requestPasswordReset } from "@/modules/auth/service";
import { defineRoute } from "@/server/route";

/** Always answers 202 with the same body, whether or not the email has an account. */
export const POST = defineRoute(
  "public",
  async (ctx) => {
    const now = ctx.deps.now();
    await enforceRateLimit(ctx.deps.db, RATE_LIMITS.resetRequestByIp, ctx.ip, now);
    const { email } = await ctx.json(passwordResetRequestInput);
    await enforceRateLimit(ctx.deps.db, RATE_LIMITS.resetRequestByEmail, email, now);
    await requestPasswordReset(ctx.deps, email);
    return { ok: true };
  },
  { status: 202 },
);
