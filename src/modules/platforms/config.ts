import { DEFAULT_STALE_AFTER_DAYS } from "./domain/verification";

/** Staleness threshold in days, from PLATFORM_STALE_AFTER_DAYS (default 90). */
export function getStaleAfterDays(): number {
  const raw = process.env.PLATFORM_STALE_AFTER_DAYS;
  if (!raw) return DEFAULT_STALE_AFTER_DAYS;
  const n = Number(raw);
  if (!Number.isInteger(n) || n <= 0) throw new Error("PLATFORM_STALE_AFTER_DAYS must be a positive integer");
  return n;
}
