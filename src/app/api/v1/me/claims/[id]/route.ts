import { enforceRateLimit } from "@/modules/auth/rate-limit";
import { TRACKING_WRITE_LIMIT } from "@/modules/tracking/domain/directory";
import { deleteClaim } from "@/modules/tracking/service";
import { defineRoute } from "@/server/route";
import { uuidParam } from "@/server/viewer";

/** Undo a "collected" mark. Only the owner's own records can be removed. */
export const DELETE = defineRoute("user", async (ctx) => {
  const userId = ctx.session!.user.id;
  const id = uuidParam(ctx.req);
  await enforceRateLimit(ctx.deps.db, TRACKING_WRITE_LIMIT, userId, ctx.deps.now());
  await deleteClaim(ctx.deps, userId, id);
  return { ok: true };
});
