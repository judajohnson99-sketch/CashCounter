import { RATE_LIMITS } from "@/modules/auth/domain/policy";
import { changeEmailInput } from "@/modules/auth/domain/validation";
import { enforceRateLimit } from "@/modules/auth/rate-limit";
import { changeEmail } from "@/modules/auth/service";
import { defineRoute } from "@/server/route";

export const PATCH = defineRoute("user", async (ctx) => {
  const session = ctx.session!;
  await enforceRateLimit(ctx.deps.db, RATE_LIMITS.accountByUser, session.user.id, ctx.deps.now());
  const input = await ctx.json(changeEmailInput);
  const user = await changeEmail(ctx.deps, session.user.id, session.sessionId, input);
  return { user };
});
