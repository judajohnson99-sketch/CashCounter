/**
 * Pure presentation helpers shared by the API and pages. No framework or database imports.
 * Amounts arrive as numeric strings from the database and stay strings: no float math.
 */
import type { AvailabilityState } from "@/modules/platforms/domain/availability";
import type { EligibilityStatus, VerificationStatus } from "@/modules/platforms/domain/types";

export const NOT_CONFIRMED = "Not confirmed";

/** "2.5000" -> "2.5", "5.0000" -> "5", "10" -> "10". Returns null for null/invalid input. */
export function trimDecimal(value: string | null): string | null {
  if (value === null) return null;
  const m = /^(-?\d+)(?:\.(\d+))?$/.exec(value.trim());
  if (!m) return null;
  const frac = (m[2] ?? "").replace(/0+$/, "");
  return frac ? `${m[1]}.${frac}` : m[1]!;
}

/** Describes a documented amount range. Unknown amounts read "Not confirmed", never zero. */
export function formatAmountRange(min: string | null, max: string | null, currencyCode: string): string {
  const lo = trimDecimal(min);
  const hi = trimDecimal(max);
  if (lo !== null && hi !== null) return lo === hi ? `${lo} ${currencyCode}` : `${lo}–${hi} ${currencyCode}`;
  if (hi !== null) return `Up to ${hi} ${currencyCode}`;
  if (lo !== null) return `At least ${lo} ${currencyCode}`;
  return `Amount ${NOT_CONFIRMED.toLowerCase()}`;
}

export const ELIGIBILITY_LABEL: Record<EligibilityStatus, string> = {
  AVAILABLE: "Available in your state",
  PARTIALLY_AVAILABLE: "Partly available in your state",
  RESTRICTED: "Not available in your state",
  UNKNOWN: NOT_CONFIRMED,
};

export const AVAILABILITY_LABEL: Record<AvailabilityState, string> = {
  AVAILABLE_NOW: "Ready to collect",
  COLLECTED: "Collected",
  UPCOMING: "Not yet",
  UNKNOWN: "Reset time not confirmed",
};

/**
 * Only http(s) URLs are rendered as links. Anything else (javascript:, data:, malformed) is dropped,
 * so a bad database value can never become a script link.
 */
export function safeExternalUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  try {
    const u = new URL(raw);
    if (u.protocol !== "https:" && u.protocol !== "http:") return null;
    if (u.username || u.password) return null;
    return u.toString();
  } catch {
    return null;
  }
}

/** Two-letter monogram for a generated tile (operator logos are never copied or hotlinked). */
export function monogram(name: string): string {
  const words = name
    .replace(/[^\p{L}\p{N} ]/gu, " ")
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return "?";
  if (words.length === 1) return words[0]!.slice(0, 2).toUpperCase();
  return (words[0]![0]! + words[1]![0]!).toUpperCase();
}

/** Stable hue (0-359) derived from the slug, so each tile keeps its color. */
export function monogramHue(slug: string): number {
  let h = 0;
  for (const ch of slug) h = (h * 31 + ch.codePointAt(0)!) % 360;
  return h;
}

/** Plain description of a documented reset. Midnight or a zone is never assumed. */
export function describeReset(rule: {
  resetType: string;
  resetLocalTime: string | null;
  resetTimezone: string | null;
  resetIntervalMinutes: number | null;
}): string {
  if (rule.resetType === "FIXED_DAILY" && rule.resetLocalTime && rule.resetTimezone) {
    return `Resets daily at ${rule.resetLocalTime.slice(0, 5)} (${rule.resetTimezone})`;
  }
  if (rule.resetType === "ROLLING_FROM_CLAIM" && rule.resetIntervalMinutes) {
    const m = rule.resetIntervalMinutes;
    const text = m % 60 === 0 ? `${m / 60} hour${m === 60 ? "" : "s"}` : `${m} minutes`;
    return `Available again ${text} after you collect`;
  }
  return `Reset time ${NOT_CONFIRMED.toLowerCase()}`;
}


export const VERIFICATION_LABEL: Record<VerificationStatus, string> = {
  VERIFIED: "Verified from official source",
  PARTIALLY_VERIFIED: "Partly verified",
  ACCOUNT_DEPENDENT: "Varies by account",
  THIRD_PARTY_REPORTED: "Third-party report, not official",
  UNVERIFIED: NOT_CONFIRMED,
  OUTDATED: "Needs re-checking",
};

/** Formats a UTC instant in the given IANA zone (UTC when none), naming the zone. */
export function formatInstant(iso: string | null, timeZone: string | null, opts: { dateOnly?: boolean } = {}): string {
  if (!iso) return NOT_CONFIRMED;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return NOT_CONFIRMED;
  const zone = timeZone ?? "UTC";
  const date: Intl.DateTimeFormatOptions = { timeZone: zone, year: "numeric", month: "short", day: "numeric" };
  const time: Intl.DateTimeFormatOptions = { hour: "numeric", minute: "2-digit", timeZoneName: "short" };
  return new Intl.DateTimeFormat("en-US", opts.dateOnly ? date : { ...date, ...time }).format(d);
}
