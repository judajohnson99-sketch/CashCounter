import { listPlatforms } from "@/modules/tracking/directory";
import { defineRoute } from "@/server/route";
import { directoryDeps, resolveViewer } from "@/server/viewer";

/** Directory of active platforms. Public; personalized when signed in, or with ?state=XX. */
export const GET = defineRoute("public", async (ctx) => {
  const viewer = await resolveViewer(ctx);
  return { jurisdictionCode: viewer.jurisdictionCode, platforms: await listPlatforms(directoryDeps(ctx), viewer) };
});
