import { runCleanupAuthJob } from "@/jobs/cleanup-auth";
import { defineRoute } from "@/server/route";

const handler = defineRoute("cron", async (ctx) => ({ ok: true, deleted: await runCleanupAuthJob(ctx.deps.db) }));

/** Vercel Cron sends GET; other schedulers may POST. Both require Bearer CRON_SECRET. */
export const GET = handler;
export const POST = handler;
