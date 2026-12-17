import { enforceRateLimit } from "@/modules/auth/rate-limit";
import { TRACKING_WRITE_LIMIT } from "@/modules/tracking/domain/directory";
import { recordClaimInput } from "@/modules/tracking/domain/validation";
import { recordClaim } from "@/modules/tracking/service";
import { defineRoute } from "@/server/route";

/** The user marks a daily reward as collected on the operator's site. Nothing is claimed for them. */
export const POST = defineRoute(
  "user",
  async (ctx) => {
    const userId = ctx.session!.user.id;
    await enforceRateLimit(ctx.deps.db, TRACKING_WRITE_LIMIT, userId, ctx.deps.now());
    const input = await ctx.json(recordClaimInput);
    return { claim: await recordClaim(ctx.deps, userId, input) };
  },
  { status: 201 },
);
