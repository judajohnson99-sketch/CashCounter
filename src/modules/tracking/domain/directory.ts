/**
 * Pure rules for the platform directory and the user's own records. No framework or database imports.
 */
import type { EligibilityStatus } from "@/modules/platforms/domain/types";

/** Only daily rewards can be marked "collected": they are the ones that recur and reset. */
export function isTrackableReward(rule: { rewardType: string; active: boolean }): boolean {
  return rule.active && rule.rewardType === "DAILY_BONUS";
}

const ELIGIBILITY_RANK: Record<EligibilityStatus, number> = {
  AVAILABLE: 0,
  PARTIALLY_AVAILABLE: 1,
  UNKNOWN: 2,
  RESTRICTED: 3,
};

/**
 * Directory order: by eligibility in the user's state (available first, restricted last), then name.
 * With no state chosen, by name only. Sponsorship is deliberately not an input, so affiliate
 * links can never change the order.
 */
export function orderPlatforms<T extends { name: string; eligibility: EligibilityStatus | null }>(items: readonly T[]): T[] {
  return [...items].sort((a, b) => {
    const ra = a.eligibility === null ? 0 : ELIGIBILITY_RANK[a.eligibility];
    const rb = b.eligibility === null ? 0 : ELIGIBILITY_RANK[b.eligibility];
    if (ra !== rb) return ra - rb;
    return a.name.localeCompare(b.name, "en", { sensitivity: "base" });
  });
}

/** A second "collected" mark for the same reward this soon is treated as a double click. */
export const DUPLICATE_CLAIM_WINDOW_MS = 60_000;

export function isDuplicateClaim(lastClaimedAt: Date | null, now: Date): boolean {
  if (!lastClaimedAt) return false;
  const elapsed = now.getTime() - lastClaimedAt.getTime();
  return elapsed >= 0 && elapsed < DUPLICATE_CLAIM_WINDOW_MS;
}

export interface BalanceEntryLike {
  currencyCode: string;
  amount: string;
  recordedAt: Date;
}

/** Newest entry per currency, sorted by currency code. Ties keep the later array element. */
export function latestBalances<T extends BalanceEntryLike>(entries: readonly T[]): T[] {
  const byCurrency = new Map<string, T>();
  for (const e of entries) {
    const cur = byCurrency.get(e.currencyCode);
    if (!cur || e.recordedAt.getTime() >= cur.recordedAt.getTime()) byCurrency.set(e.currencyCode, e);
  }
  return [...byCurrency.values()].sort((a, b) => a.currencyCode.localeCompare(b.currencyCode));
}

/** Writes to the user's own records (profile, collected marks, balances): per user, per 15 minutes. */
export const TRACKING_WRITE_LIMIT = { name: "tracking:user", limit: 120, windowMs: 15 * 60_000 } as const;
/** Directory reads by signed-out visitors: per IP, per 15 minutes. */
export const DIRECTORY_READ_LIMIT = { name: "directory:ip", limit: 300, windowMs: 15 * 60_000 } as const;
