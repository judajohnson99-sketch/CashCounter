import { z } from "zod";
import { validateSession } from "@/modules/auth/service";
import { enforceRateLimit } from "@/modules/auth/rate-limit";
import { getStaleAfterDays } from "@/modules/platforms/config";
import { DIRECTORY_READ_LIMIT } from "@/modules/tracking/domain/directory";
import { stateCodeSchema } from "@/modules/tracking/domain/validation";
import type { DirectoryDeps, Viewer } from "@/modules/tracking/directory";
import { getProfile } from "@/modules/tracking/service";
import { AuthError } from "@/modules/auth/domain/errors";
import type { RouteContext } from "./route";

const SLUG_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/**
 * Who is reading a public directory route. A valid session adds the user's saved state and zone;
 * a signed-out visitor may pass ?state=XX. Signed-out reads are rate limited per IP.
 */
export async function resolveViewer(ctx: RouteContext): Promise<Viewer> {
  const session = ctx.sessionToken ? await validateSession(ctx.deps, ctx.sessionToken, { renew: false }) : null;
  if (session) {
    const profile = await getProfile(ctx.deps.db, session.user.id);
    return { userId: session.user.id, jurisdictionCode: profile.homeState, timeZone: profile.timeZone };
  }
  await enforceRateLimit(ctx.deps.db, DIRECTORY_READ_LIMIT, ctx.ip, ctx.deps.now());
  const raw = new URL(ctx.req.url).searchParams.get("state");
  const state = raw ? stateCodeSchema.safeParse(raw) : null;
  if (state && !state.success) {
    throw new AuthError("validation_failed", "Some fields are invalid.", { fields: { state: "Choose a state" } });
  }
  return { userId: null, jurisdictionCode: state?.data ?? null, timeZone: null };
}

export function directoryDeps(ctx: RouteContext): DirectoryDeps {
  return { db: ctx.deps.db, now: ctx.deps.now, staleAfterDays: getStaleAfterDays() };
}

/** Last path segment, decoded. Route handlers here take only the request, so params come from the URL. */
export function lastSegment(req: Request): string {
  const parts = new URL(req.url).pathname.split("/").filter(Boolean);
  try {
    return decodeURIComponent(parts.at(-1) ?? "");
  } catch {
    return "";
  }
}

export function slugParam(req: Request): string {
  const slug = lastSegment(req);
  if (slug.length > 100 || !SLUG_RE.test(slug)) throw new AuthError("not_found", "That platform was not found.");
  return slug;
}

export function uuidParam(req: Request): string {
  const id = z.uuid().safeParse(lastSegment(req));
  if (!id.success) throw new AuthError("not_found", "That record was not found.");
  return id.data;
}
