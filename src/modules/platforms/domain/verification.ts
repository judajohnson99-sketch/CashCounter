import type { StoredVerificationStatus, VerificationStatus } from "./types";

export const DEFAULT_STALE_AFTER_DAYS = 90;
const DAY_MS = 86_400_000;

/**
 * A record is stale when it was never verified, or last verified more than `staleAfterDays`
 * (elapsed 24-hour days) before `now`.
 */
export function isStale(lastVerifiedAt: Date | null, now: Date, staleAfterDays = DEFAULT_STALE_AFTER_DAYS): boolean {
  if (!lastVerifiedAt) return true;
  return now.getTime() - lastVerifiedAt.getTime() > staleAfterDays * DAY_MS;
}

/**
 * Read-time status. OUTDATED is derived, never stored: the stored status is returned unchanged
 * unless a past verification has aged beyond the threshold. Never-verified rows keep their
 * stored status (UNVERIFIED, THIRD_PARTY_REPORTED, ...) because there is no verification to age.
 */
export function effectiveVerificationStatus(
  stored: StoredVerificationStatus,
  lastVerifiedAt: Date | null,
  now: Date,
  staleAfterDays = DEFAULT_STALE_AFTER_DAYS,
): VerificationStatus {
  if (lastVerifiedAt && isStale(lastVerifiedAt, now, staleAfterDays)) return "OUTDATED";
  return stored;
}

/** Strongest first. Used to report the weakest status among several rows. */
const STRENGTH: VerificationStatus[] = [
  "VERIFIED",
  "PARTIALLY_VERIFIED",
  "ACCOUNT_DEPENDENT",
  "THIRD_PARTY_REPORTED",
  "UNVERIFIED",
  "OUTDATED",
];

export function weakestVerificationStatus(statuses: VerificationStatus[]): VerificationStatus | null {
  let worst: VerificationStatus | null = null;
  for (const s of statuses) {
    if (worst === null || STRENGTH.indexOf(s) > STRENGTH.indexOf(worst)) worst = s;
  }
  return worst;
}
