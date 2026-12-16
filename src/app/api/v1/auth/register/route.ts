import { RATE_LIMITS } from "@/modules/auth/domain/policy";
import { registerInput } from "@/modules/auth/domain/validation";
import { enforceRateLimit } from "@/modules/auth/rate-limit";
import { register } from "@/modules/auth/service";
import { sessionCookie } from "@/server/cookies";
import { defineRoute } from "@/server/route";

export const POST = defineRoute(
  "public",
  async (ctx) => {
    await enforceRateLimit(ctx.deps.db, RATE_LIMITS.registerByIp, ctx.ip, ctx.deps.now());
    const input = await ctx.json(registerInput);
    const { user, session } = await register(ctx.deps, input);
    ctx.setCookies.push(sessionCookie(session.token, session.expiresAt, ctx.deps.now()));
    return { user };
  },
  { status: 201 },
);
