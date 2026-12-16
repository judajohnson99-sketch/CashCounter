import { Temporal } from "temporal-polyfill";
import type { ClaimRecord, ResetRuleInput } from "./types";

/**
 * Availability engine (pure). Given a reward's reset rule, the user's claim history, the user's
 * IANA zone and the current instant, says whether the reward can be collected now and when next.
 *
 * - FIXED_DAILY: the window runs from one operator-local reset to the next, computed in the
 *   operator's IANA zone with Temporal (DST aware). A reset time that falls in a skipped hour moves
 *   forward by the length of the gap; one in a repeated hour happens at its first occurrence
 *   (Temporal "compatible" disambiguation, the same rule as RFC 5545 calendars).
 *   COLLECTED when a confirmed claim lies in [windowStart, windowEnd).
 * - ROLLING_FROM_CLAIM: next = last confirmed claim + documented interval (elapsed time).
 *   UPCOMING while waiting; AVAILABLE_NOW with no prior claim.
 * - UNKNOWN reset, or any missing or invalid field: UNKNOWN, no times, no reminders.
 *   Midnight and a shared timezone are never assumed.
 * Claims timestamped after `now` are ignored as invalid.
 */

export type AvailabilityState = "AVAILABLE_NOW" | "COLLECTED" | "UPCOMING" | "UNKNOWN";

export type AvailabilityReasonCode =
  | "FIXED_DAILY_NOT_COLLECTED"
  | "FIXED_DAILY_COLLECTED"
  | "ROLLING_NO_CLAIM"
  | "ROLLING_INTERVAL_ELAPSED"
  | "ROLLING_WAITING"
  | "RESET_UNKNOWN"
  | "MISSING_RESET_TIME"
  | "INVALID_RESET_TIME"
  | "MISSING_TIMEZONE"
  | "INVALID_TIMEZONE"
  | "MISSING_INTERVAL";

export interface LocalDisplay {
  timeZone: string;
  /** Wall-clock time in that zone, e.g. "2026-03-09T00:00:00". */
  localDateTime: string;
  /** UTC offset in effect at that instant, e.g. "-07:00". */
  offset: string;
  /** Human-readable, e.g. "Mar 9, 2026, 12:00 AM MST". */
  text: string;
}

export interface InstantDisplay {
  /** In the operator's reset zone; null when the rule has no (valid) zone. */
  operator: LocalDisplay | null;
  /** In the user's zone; null when the user's zone is invalid. */
  user: LocalDisplay | null;
}

export interface AvailabilityResult {
  state: AvailabilityState;
  /** UTC instant the reward next becomes available. Null when available now or unknown. */
  nextAvailableAt: Date | null;
  /** FIXED_DAILY only: the current window [windowStart, windowEnd). */
  windowStart: Date | null;
  windowEnd: Date | null;
  /** True only when nextAvailableAt was computed from documented data. */
  canScheduleReminder: boolean;
  reason: { code: AvailabilityReasonCode; message: string };
  display: {
    nextAvailable: InstantDisplay | null;
    /** FIXED_DAILY AVAILABLE_NOW: when the current window closes. */
    windowEnds: InstantDisplay | null;
  };
}

export interface AvailabilityInput {
  rule: ResetRuleInput;
  claims: ClaimRecord[];
  userTimeZone: string;
  now: Date;
}

const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)(?::([0-5]\d))?$/;

function parseLocalTime(value: string): Temporal.PlainTime | null {
  const m = TIME_RE.exec(value);
  if (!m) return null;
  return new Temporal.PlainTime(Number(m[1]), Number(m[2]), Number(m[3] ?? 0));
}

export function isValidTimeZone(tz: string): boolean {
  try {
    Temporal.Instant.fromEpochMilliseconds(0).toZonedDateTimeISO(tz);
    return true;
  } catch {
    return false;
  }
}

function toInstant(d: Date): Temporal.Instant {
  return Temporal.Instant.fromEpochMilliseconds(d.getTime());
}

function toDate(i: Temporal.Instant): Date {
  return new Date(i.epochMilliseconds);
}

/** The instant of `time` on `date` in `tz`, DST-resolved with "compatible" disambiguation. */
function resetInstant(date: Temporal.PlainDate, time: Temporal.PlainTime, tz: string): Temporal.Instant {
  return Temporal.ZonedDateTime.from(
    { year: date.year, month: date.month, day: date.day, hour: time.hour, minute: time.minute, second: time.second, timeZone: tz },
    { disambiguation: "compatible" },
  ).toInstant();
}

function localDisplay(at: Date, tz: string | null): LocalDisplay | null {
  if (!tz || !isValidTimeZone(tz)) return null;
  const zdt = toInstant(at).toZonedDateTimeISO(tz);
  const text = new Intl.DateTimeFormat("en-US", {
    timeZone: tz,
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
  }).format(at);
  return {
    timeZone: tz,
    localDateTime: zdt.toPlainDateTime().toString({ smallestUnit: "second" }),
    offset: zdt.offset,
    text,
  };
}

function instantDisplay(at: Date, operatorTz: string | null, userTz: string): InstantDisplay {
  return { operator: localDisplay(at, operatorTz), user: localDisplay(at, userTz) };
}

function unknown(code: AvailabilityReasonCode, message: string): AvailabilityResult {
  return {
    state: "UNKNOWN",
    nextAvailableAt: null,
    windowStart: null,
    windowEnd: null,
    canScheduleReminder: false,
    reason: { code, message },
    display: { nextAvailable: null, windowEnds: null },
  };
}

function validClaims(claims: ClaimRecord[], now: Date): Date[] {
  return claims.filter((c) => c.confirmed && c.claimedAt.getTime() <= now.getTime()).map((c) => c.claimedAt);
}

function fixedDaily(input: AvailabilityInput): AvailabilityResult {
  const { rule, now, userTimeZone } = input;
  if (!rule.resetLocalTime) return unknown("MISSING_RESET_TIME", "The reset time is not documented.");
  const time = parseLocalTime(rule.resetLocalTime);
  if (!time) return unknown("INVALID_RESET_TIME", "The stored reset time is not a valid time of day.");
  if (!rule.resetTimeZone) return unknown("MISSING_TIMEZONE", "The reset timezone is not documented.");
  const tz = rule.resetTimeZone;
  if (!isValidTimeZone(tz)) return unknown("INVALID_TIMEZONE", "The stored reset timezone is not a valid IANA zone.");

  const nowInstant = toInstant(now);
  const today = nowInstant.toZonedDateTimeISO(tz).toPlainDate();
  const todayReset = resetInstant(today, time, tz);
  let start: Temporal.Instant;
  let end: Temporal.Instant;
  if (Temporal.Instant.compare(nowInstant, todayReset) >= 0) {
    start = todayReset;
    end = resetInstant(today.add({ days: 1 }), time, tz);
  } else {
    start = resetInstant(today.subtract({ days: 1 }), time, tz);
    end = todayReset;
  }
  const windowStart = toDate(start);
  const windowEnd = toDate(end);
  const collected = validClaims(input.claims, now).some(
    (c) => c.getTime() >= windowStart.getTime() && c.getTime() < windowEnd.getTime(),
  );
  if (collected) {
    return {
      state: "COLLECTED",
      nextAvailableAt: windowEnd,
      windowStart,
      windowEnd,
      canScheduleReminder: true,
      reason: { code: "FIXED_DAILY_COLLECTED", message: "Already collected in the current window." },
      display: { nextAvailable: instantDisplay(windowEnd, tz, userTimeZone), windowEnds: null },
    };
  }
  return {
    state: "AVAILABLE_NOW",
    nextAvailableAt: null,
    windowStart,
    windowEnd,
    canScheduleReminder: false,
    reason: { code: "FIXED_DAILY_NOT_COLLECTED", message: "Not collected in the current window." },
    display: { nextAvailable: null, windowEnds: instantDisplay(windowEnd, tz, userTimeZone) },
  };
}

function rollingFromClaim(input: AvailabilityInput): AvailabilityResult {
  const { rule, now, userTimeZone } = input;
  const minutes = rule.resetIntervalMinutes;
  if (minutes === null || !Number.isInteger(minutes) || minutes <= 0) {
    return unknown("MISSING_INTERVAL", "The interval between claims is not documented.");
  }
  const operatorTz = rule.resetTimeZone && isValidTimeZone(rule.resetTimeZone) ? rule.resetTimeZone : null;
  const claims = validClaims(input.claims, now);
  const base = { windowStart: null, windowEnd: null } as const;
  if (claims.length === 0) {
    return {
      ...base,
      state: "AVAILABLE_NOW",
      nextAvailableAt: null,
      canScheduleReminder: false,
      reason: { code: "ROLLING_NO_CLAIM", message: "No confirmed claim on record." },
      display: { nextAvailable: null, windowEnds: null },
    };
  }
  const last = Math.max(...claims.map((c) => c.getTime()));
  const next = new Date(last + minutes * 60_000);
  if (next.getTime() <= now.getTime()) {
    return {
      ...base,
      state: "AVAILABLE_NOW",
      nextAvailableAt: null,
      canScheduleReminder: false,
      reason: { code: "ROLLING_INTERVAL_ELAPSED", message: "The interval since the last claim has passed." },
      display: { nextAvailable: null, windowEnds: null },
    };
  }
  return {
    ...base,
    state: "UPCOMING",
    nextAvailableAt: next,
    canScheduleReminder: true,
    reason: { code: "ROLLING_WAITING", message: "Waiting for the interval since the last claim." },
    display: { nextAvailable: instantDisplay(next, operatorTz, userTimeZone), windowEnds: null },
  };
}

export function computeAvailability(input: AvailabilityInput): AvailabilityResult {
  switch (input.rule.resetType) {
    case "FIXED_DAILY":
      return fixedDaily(input);
    case "ROLLING_FROM_CLAIM":
      return rollingFromClaim(input);
    case "UNKNOWN":
      return unknown("RESET_UNKNOWN", "When this reward resets is not confirmed.");
  }
}
