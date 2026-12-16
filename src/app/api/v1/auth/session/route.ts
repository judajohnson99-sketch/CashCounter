import { defineRoute } from "@/server/route";

export const GET = defineRoute("user", async (ctx) => ({ user: ctx.session!.user }));
