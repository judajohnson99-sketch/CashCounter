import { enforceRateLimit } from "@/modules/auth/rate-limit";
import { TRACKING_WRITE_LIMIT } from "@/modules/tracking/domain/directory";
import { updateProfileInput } from "@/modules/tracking/domain/validation";
import { getProfile, updateProfile } from "@/modules/tracking/service";
import { defineRoute } from "@/server/route";

export const GET = defineRoute("user", async (ctx) => ({ profile: await getProfile(ctx.deps.db, ctx.session!.user.id) }));

/** Home state (for eligibility) and IANA time zone (for display). Both may be cleared with null. */
export const PATCH = defineRoute("user", async (ctx) => {
  const userId = ctx.session!.user.id;
  await enforceRateLimit(ctx.deps.db, TRACKING_WRITE_LIMIT, userId, ctx.deps.now());
  const input = await ctx.json(updateProfileInput);
  return { profile: await updateProfile(ctx.deps, userId, input) };
});
