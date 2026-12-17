import { and, desc, eq } from "drizzle-orm";
import type { Db } from "@/db/client";
import { balanceEntries, jurisdictions, platforms, rewardClaims, rewardRules, userProfiles } from "@/db/schema";
import { AuthError } from "@/modules/auth/domain/errors";
import { isDuplicateClaim, isTrackableReward, latestBalances } from "./domain/directory";
import type { RecordBalanceInput, RecordClaimInput, UpdateProfileInput } from "./domain/validation";
import type { BalanceDto, ClaimDto, ProfileDto } from "./dto";

export interface TrackingDeps {
  db: Db;
  now: () => Date;
}

export async function getProfile(db: Db, userId: string): Promise<ProfileDto> {
  const row = await db.query.userProfiles.findFirst({ where: eq(userProfiles.userId, userId) });
  return { homeState: row?.homeState ?? null, timeZone: row?.timeZone ?? null };
}

export async function updateProfile(deps: TrackingDeps, userId: string, input: UpdateProfileInput): Promise<ProfileDto> {
  if (input.homeState) {
    const j = await deps.db.query.jurisdictions.findFirst({ where: eq(jurisdictions.code, input.homeState) });
    if (!j) throw new AuthError("validation_failed", "Some fields are invalid.", { fields: { homeState: "Choose a US state or DC" } });
  }
  const values = { userId, homeState: input.homeState, timeZone: input.timeZone, updatedAt: deps.now() };
  await deps.db
    .insert(userProfiles)
    .values(values)
    .onConflictDoUpdate({ target: userProfiles.userId, set: { homeState: values.homeState, timeZone: values.timeZone, updatedAt: values.updatedAt } });
  return { homeState: input.homeState, timeZone: input.timeZone };
}

/** Records that the user collected a daily reward themselves. The app never claims anything. */
export async function recordClaim(deps: TrackingDeps, userId: string, input: RecordClaimInput): Promise<ClaimDto> {
  const { db } = deps;
  const [rule] = await db
    .select({ id: rewardRules.id, rewardType: rewardRules.rewardType, active: rewardRules.active, platformActive: platforms.active })
    .from(rewardRules)
    .innerJoin(platforms, eq(rewardRules.platformId, platforms.id))
    .where(eq(rewardRules.id, input.rewardRuleId));
  if (!rule || !rule.platformActive || !isTrackableReward(rule)) {
    throw new AuthError("not_found", "That daily reward was not found.");
  }
  const now = deps.now();
  const [last] = await db
    .select({ claimedAt: rewardClaims.claimedAt })
    .from(rewardClaims)
    .where(and(eq(rewardClaims.userId, userId), eq(rewardClaims.rewardRuleId, rule.id)))
    .orderBy(desc(rewardClaims.claimedAt))
    .limit(1);
  if (isDuplicateClaim(last?.claimedAt ?? null, now)) {
    throw new AuthError("conflict", "You already marked this as collected a moment ago.");
  }
  const [row] = await db.insert(rewardClaims).values({ userId, rewardRuleId: rule.id, claimedAt: now }).returning();
  return { id: row!.id, rewardRuleId: row!.rewardRuleId, claimedAt: row!.claimedAt.toISOString() };
}

/** Undo a "collected" mark. Only the owner can; other users' ids read as not found. */
export async function deleteClaim(deps: TrackingDeps, userId: string, claimId: string): Promise<void> {
  const deleted = await deps.db
    .delete(rewardClaims)
    .where(and(eq(rewardClaims.id, claimId), eq(rewardClaims.userId, userId)))
    .returning({ id: rewardClaims.id });
  if (deleted.length === 0) throw new AuthError("not_found", "That record was not found.");
}

export function balanceDto(b: typeof balanceEntries.$inferSelect): BalanceDto {
  return {
    id: b.id,
    platformId: b.platformId,
    currencyCode: b.currencyCode,
    amount: b.amount,
    recordedAt: b.recordedAt.toISOString(),
    label: "Recorded by you",
  };
}

/** Stores a balance the user typed in. It is labelled "recorded by you" and never verified. */
export async function recordBalance(deps: TrackingDeps, userId: string, input: RecordBalanceInput): Promise<BalanceDto> {
  const p = await deps.db.query.platforms.findFirst({ where: and(eq(platforms.id, input.platformId), eq(platforms.active, true)) });
  if (!p) throw new AuthError("not_found", "That platform was not found.");
  const [row] = await deps.db
    .insert(balanceEntries)
    .values({ userId, platformId: p.id, currencyCode: input.currencyCode, amount: input.amount, recordedAt: deps.now() })
    .returning();
  return balanceDto(row!);
}

/** The user's current balances across all platforms (newest entry per platform and currency). */
export async function listAllBalances(db: Db, userId: string): Promise<BalanceDto[]> {
  const rows = await db.select().from(balanceEntries).where(eq(balanceEntries.userId, userId));
  const byPlatform = new Map<string, (typeof rows)[number][]>();
  for (const r of rows) byPlatform.set(r.platformId, [...(byPlatform.get(r.platformId) ?? []), r]);
  return [...byPlatform.values()].flatMap((list) => latestBalances(list).map(balanceDto));
}
