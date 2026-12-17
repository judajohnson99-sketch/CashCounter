import "server-only";
import { asc } from "drizzle-orm";
import { getDb } from "@/db/client";
import { jurisdictions } from "@/db/schema";
import type { PublicUser } from "@/modules/auth/service";
import { getStaleAfterDays } from "@/modules/platforms/config";
import { stateCodeSchema } from "@/modules/tracking/domain/validation";
import type { DirectoryDeps, Viewer } from "@/modules/tracking/directory";
import { getProfile } from "@/modules/tracking/service";
import { getCurrentUser } from "./current-user";

/** Viewer for server-rendered directory pages: saved profile when signed in, else ?state=. */
export async function pageViewer(stateParam: string | string[] | undefined): Promise<{ user: PublicUser | null; viewer: Viewer }> {
  const user = await getCurrentUser();
  if (user) {
    const profile = await getProfile(getDb(), user.id);
    return { user, viewer: { userId: user.id, jurisdictionCode: profile.homeState, timeZone: profile.timeZone } };
  }
  const parsed = typeof stateParam === "string" ? stateCodeSchema.safeParse(stateParam) : null;
  return { user: null, viewer: { userId: null, jurisdictionCode: parsed?.success ? parsed.data : null, timeZone: null } };
}

export function pageDirectoryDeps(): DirectoryDeps {
  return { db: getDb(), now: () => new Date(), staleAfterDays: getStaleAfterDays() };
}

export async function listJurisdictions(): Promise<{ code: string; name: string }[]> {
  return getDb().select({ code: jurisdictions.code, name: jurisdictions.name }).from(jurisdictions).orderBy(asc(jurisdictions.name));
}
