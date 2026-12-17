import { AuthError } from "@/modules/auth/domain/errors";
import { getPlatformDetail } from "@/modules/tracking/directory";
import { defineRoute } from "@/server/route";
import { directoryDeps, resolveViewer, slugParam } from "@/server/viewer";

/** One platform with its documented rules and sources. Public; personalized when signed in. */
export const GET = defineRoute("public", async (ctx) => {
  const slug = slugParam(ctx.req);
  const viewer = await resolveViewer(ctx);
  const platform = await getPlatformDetail(directoryDeps(ctx), viewer, slug);
  if (!platform) throw new AuthError("not_found", "That platform was not found.");
  return { platform };
});
