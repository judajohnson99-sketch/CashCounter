import { enforceRateLimit } from "@/modules/auth/rate-limit";
import { TRACKING_WRITE_LIMIT } from "@/modules/tracking/domain/directory";
import { recordBalanceInput } from "@/modules/tracking/domain/validation";
import { listAllBalances, recordBalance } from "@/modules/tracking/service";
import { defineRoute } from "@/server/route";

/** Balances the user typed in, labelled "recorded by you". The app cannot verify them. */
export const GET = defineRoute("user", async (ctx) => ({ balances: await listAllBalances(ctx.deps.db, ctx.session!.user.id) }));

export const POST = defineRoute(
  "user",
  async (ctx) => {
    const userId = ctx.session!.user.id;
    await enforceRateLimit(ctx.deps.db, TRACKING_WRITE_LIMIT, userId, ctx.deps.now());
    const input = await ctx.json(recordBalanceInput);
    return { balance: await recordBalance(ctx.deps, userId, input) };
  },
  { status: 201 },
);
