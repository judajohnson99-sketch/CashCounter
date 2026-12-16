import { RATE_LIMITS } from "@/modules/auth/domain/policy";
import { deleteAccountInput } from "@/modules/auth/domain/validation";
import { enforceRateLimit } from "@/modules/auth/rate-limit";
import { deleteAccount } from "@/modules/auth/service";
import { clearSessionCookie } from "@/server/cookies";
import { defineRoute } from "@/server/route";

/** Hard delete, confirmed with the current password. */
export const DELETE = defineRoute("user", async (ctx) => {
  const session = ctx.session!;
  await enforceRateLimit(ctx.deps.db, RATE_LIMITS.accountByUser, session.user.id, ctx.deps.now());
  const input = await ctx.json(deleteAccountInput);
  await deleteAccount(ctx.deps, session.user.id, input);
  ctx.setCookies.length = 0;
  ctx.setCookies.push(clearSessionCookie());
  return { ok: true };
});
