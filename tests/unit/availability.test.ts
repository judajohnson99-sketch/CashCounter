import { describe, expect, it } from "vitest";
import { computeAvailability, type AvailabilityResult } from "@/modules/platforms/domain/availability";
import type { ClaimRecord, ResetRuleInput } from "@/modules/platforms/domain/types";

const T = (iso: string) => new Date(iso);
const HOUR = 3_600_000;
const claim = (iso: string, confirmed = true): ClaimRecord => ({ claimedAt: T(iso), confirmed });
const fixed = (resetLocalTime: string | null, resetTimeZone: string | null): ResetRuleInput => ({
  resetType: "FIXED_DAILY",
  resetLocalTime,
  resetTimeZone,
  resetIntervalMinutes: null,
});
const rolling = (minutes: number | null, resetTimeZone: string | null = null): ResetRuleInput => ({
  resetType: "ROLLING_FROM_CLAIM",
  resetLocalTime: null,
  resetTimeZone,
  resetIntervalMinutes: minutes,
});

function run(rule: ResetRuleInput, now: string, claims: ClaimRecord[] = [], userTimeZone = "America/New_York"): AvailabilityResult {
  return computeAvailability({ rule, claims, userTimeZone, now: T(now) });
}

const iso = (d: Date | null) => d?.toISOString() ?? null;

interface FixedCase {
  name: string;
  rule: ResetRuleInput;
  now: string;
  claims?: ClaimRecord[];
  state: AvailabilityResult["state"];
  windowStart: string;
  windowEnd: string;
  /** Expected window length in hours (proves 23/24/25-hour days). */
  hours?: number;
}

describe("FIXED_DAILY", () => {
  const NY0 = fixed("00:00", "America/New_York");
  const NY9 = fixed("09:00", "America/New_York");
  const NY0230 = fixed("02:30", "America/New_York");
  const NY0130 = fixed("01:30", "America/New_York");
  const PHX0 = fixed("00:00", "America/Phoenix");
  const SCL0 = fixed("00:00", "America/Santiago");

  it.each<FixedCase>([
    // Ordinary day.
    { name: "no claims -> available", rule: NY0, now: "2026-06-15T15:00:00Z", state: "AVAILABLE_NOW", windowStart: "2026-06-15T04:00:00.000Z", windowEnd: "2026-06-16T04:00:00.000Z", hours: 24 },
    { name: "claim exactly at window start counts", rule: NY0, now: "2026-06-15T15:00:00Z", claims: [claim("2026-06-15T04:00:00Z")], state: "COLLECTED", windowStart: "2026-06-15T04:00:00.000Z", windowEnd: "2026-06-16T04:00:00.000Z" },
    { name: "claim 1 ms before reset belongs to the previous window", rule: NY0, now: "2026-06-15T15:00:00Z", claims: [claim("2026-06-15T03:59:59.999Z")], state: "AVAILABLE_NOW", windowStart: "2026-06-15T04:00:00.000Z", windowEnd: "2026-06-16T04:00:00.000Z" },
    { name: "unconfirmed claim does not count", rule: NY0, now: "2026-06-15T15:00:00Z", claims: [claim("2026-06-15T05:00:00Z", false)], state: "AVAILABLE_NOW", windowStart: "2026-06-15T04:00:00.000Z", windowEnd: "2026-06-16T04:00:00.000Z" },
    { name: "claim timestamped after now is ignored", rule: NY0, now: "2026-06-15T15:00:00Z", claims: [claim("2026-06-15T16:00:00Z")], state: "AVAILABLE_NOW", windowStart: "2026-06-15T04:00:00.000Z", windowEnd: "2026-06-16T04:00:00.000Z" },
    // Reset later in the operator's day than "now": the current window started yesterday.
    { name: "before today's reset, yesterday's claim still covers", rule: NY9, now: "2026-06-15T12:00:00Z", claims: [claim("2026-06-14T20:00:00Z")], state: "COLLECTED", windowStart: "2026-06-14T13:00:00.000Z", windowEnd: "2026-06-15T13:00:00.000Z" },
    { name: "exactly at reset a new window opens", rule: NY9, now: "2026-06-15T13:00:00Z", claims: [claim("2026-06-14T20:00:00Z")], state: "AVAILABLE_NOW", windowStart: "2026-06-15T13:00:00.000Z", windowEnd: "2026-06-16T13:00:00.000Z" },
    { name: "1 ms before reset still collected", rule: NY9, now: "2026-06-15T12:59:59.999Z", claims: [claim("2026-06-15T12:59:59.000Z")], state: "COLLECTED", windowStart: "2026-06-14T13:00:00.000Z", windowEnd: "2026-06-15T13:00:00.000Z" },

    // Spring forward (US, 2026-03-08): midnight reset gives a 23-hour day.
    { name: "spring forward, midnight reset: 23-hour window", rule: NY0, now: "2026-03-08T12:00:00Z", claims: [claim("2026-03-08T05:00:00Z")], state: "COLLECTED", windowStart: "2026-03-08T05:00:00.000Z", windowEnd: "2026-03-09T04:00:00.000Z", hours: 23 },
    // Reset time inside the skipped hour (02:30 does not exist on 2026-03-08): resolves forward to 03:30 EDT.
    { name: "skipped hour: before the shifted reset, previous window", rule: NY0230, now: "2026-03-08T07:00:00Z", claims: [claim("2026-03-07T08:00:00Z")], state: "COLLECTED", windowStart: "2026-03-07T07:30:00.000Z", windowEnd: "2026-03-08T07:30:00.000Z", hours: 24 },
    { name: "skipped hour: after the shifted reset, 23-hour window", rule: NY0230, now: "2026-03-08T08:00:00Z", state: "AVAILABLE_NOW", windowStart: "2026-03-08T07:30:00.000Z", windowEnd: "2026-03-09T06:30:00.000Z", hours: 23 },

    // Fall back (US, 2026-11-01): midnight reset gives a 25-hour day.
    { name: "fall back, midnight reset: 25-hour window", rule: NY0, now: "2026-11-01T12:00:00Z", state: "AVAILABLE_NOW", windowStart: "2026-11-01T04:00:00.000Z", windowEnd: "2026-11-02T05:00:00.000Z", hours: 25 },
    // Reset time inside the repeated hour (01:30 happens twice): only the first occurrence resets.
    { name: "repeated hour: reset at the first 01:30 (EDT)", rule: NY0130, now: "2026-11-01T05:30:00Z", claims: [claim("2026-10-31T06:00:00Z")], state: "AVAILABLE_NOW", windowStart: "2026-11-01T05:30:00.000Z", windowEnd: "2026-11-02T06:30:00.000Z", hours: 25 },
    { name: "repeated hour: the second 01:30 (EST) does not reset again", rule: NY0130, now: "2026-11-01T06:45:00Z", claims: [claim("2026-11-01T05:45:00Z")], state: "COLLECTED", windowStart: "2026-11-01T05:30:00.000Z", windowEnd: "2026-11-02T06:30:00.000Z" },
    { name: "repeated hour: just before the first 01:30, previous window", rule: NY0130, now: "2026-11-01T05:29:59.999Z", claims: [claim("2026-10-31T05:30:00Z")], state: "COLLECTED", windowStart: "2026-10-31T05:30:00.000Z", windowEnd: "2026-11-01T05:30:00.000Z", hours: 24 },

    // Zone without DST: always 24 hours, even on US transition days.
    { name: "Phoenix on US spring-forward day: 24 hours", rule: PHX0, now: "2026-03-08T12:00:00Z", claims: [claim("2026-03-08T07:30:00Z")], state: "COLLECTED", windowStart: "2026-03-08T07:00:00.000Z", windowEnd: "2026-03-09T07:00:00.000Z", hours: 24 },
    { name: "Phoenix on US fall-back day: 24 hours", rule: PHX0, now: "2026-11-01T12:00:00Z", state: "AVAILABLE_NOW", windowStart: "2026-11-01T07:00:00.000Z", windowEnd: "2026-11-02T07:00:00.000Z", hours: 24 },

    // DST transition at midnight (Chile): a midnight reset falls in the skipped hour / next to the repeated hour.
    { name: "Santiago: midnight does not exist on 2026-09-06, resolves to 01:00", rule: SCL0, now: "2026-09-06T12:00:00Z", state: "AVAILABLE_NOW", windowStart: "2026-09-06T04:00:00.000Z", windowEnd: "2026-09-07T03:00:00.000Z", hours: 23 },
    { name: "Santiago: fall-back night gives a 25-hour window", rule: SCL0, now: "2026-04-04T12:00:00Z", state: "AVAILABLE_NOW", windowStart: "2026-04-04T03:00:00.000Z", windowEnd: "2026-04-05T04:00:00.000Z", hours: 25 },
  ])("$name", ({ rule, now, claims, state, windowStart, windowEnd, hours }) => {
    const res = run(rule, now, claims);
    expect(res.state).toBe(state);
    expect(iso(res.windowStart)).toBe(windowStart);
    expect(iso(res.windowEnd)).toBe(windowEnd);
    if (hours !== undefined) expect((res.windowEnd!.getTime() - res.windowStart!.getTime()) / HOUR).toBe(hours);
    if (state === "COLLECTED") {
      expect(iso(res.nextAvailableAt)).toBe(windowEnd);
      expect(res.canScheduleReminder).toBe(true);
    } else {
      expect(res.nextAvailableAt).toBeNull();
      expect(res.canScheduleReminder).toBe(false);
    }
  });

  it("accepts HH:MM:SS reset times", () => {
    expect(iso(run(fixed("09:00:30", "America/Chicago"), "2026-06-15T18:00:00Z").windowStart)).toBe("2026-06-15T14:00:30.000Z");
  });

  it("walks every day across both 2026 US transitions: windows are contiguous and 23/24/25 hours", () => {
    const rule = fixed("02:30", "America/New_York");
    const lengths = new Set<number>();
    let prev: { start: number; end: number } | null = null;
    for (let t = T("2026-03-01T00:00:00Z").getTime(); t < T("2026-11-10T00:00:00Z").getTime(); t += 15 * 60_000) {
      const res = run(rule, new Date(t).toISOString());
      const start = res.windowStart!.getTime();
      const end = res.windowEnd!.getTime();
      expect(start).toBeLessThanOrEqual(t);
      expect(end).toBeGreaterThan(t);
      // Either the same window as before, or a new one starting exactly where the previous ended.
      if (prev && start !== prev.start) expect(start).toBe(prev.end);
      lengths.add((end - start) / HOUR);
      prev = { start, end };
    }
    expect([...lengths].sort()).toEqual([23, 24, 25]);
  });
});

describe("display values", () => {
  it("Phoenix operator, New York user during DST: operator midnight is 03:00 for the user", () => {
    const res = run(fixed("00:00", "America/Phoenix"), "2026-03-08T12:00:00Z", [claim("2026-03-08T07:30:00Z")], "America/New_York");
    expect(iso(res.nextAvailableAt)).toBe("2026-03-09T07:00:00.000Z");
    expect(res.display.nextAvailable?.operator).toMatchObject({ timeZone: "America/Phoenix", localDateTime: "2026-03-09T00:00:00", offset: "-07:00" });
    expect(res.display.nextAvailable?.user).toMatchObject({ timeZone: "America/New_York", localDateTime: "2026-03-09T03:00:00", offset: "-04:00" });
  });

  it("Los Angeles operator, India user: half-hour offset and a different calendar date", () => {
    const res = run(fixed("00:00", "America/Los_Angeles"), "2026-07-01T10:00:00Z", [claim("2026-07-01T08:00:00Z")], "Asia/Kolkata");
    expect(iso(res.nextAvailableAt)).toBe("2026-07-02T07:00:00.000Z");
    expect(res.display.nextAvailable?.operator).toMatchObject({ localDateTime: "2026-07-02T00:00:00", offset: "-07:00" });
    expect(res.display.nextAvailable?.user).toMatchObject({ localDateTime: "2026-07-02T12:30:00", offset: "+05:30" });
    expect(res.display.nextAvailable?.user?.text).toContain("12:30");
  });

  it("the user's zone never changes the operator's window", () => {
    const a = run(fixed("00:00", "America/Los_Angeles"), "2026-07-01T10:00:00Z", [], "Pacific/Auckland");
    const b = run(fixed("00:00", "America/Los_Angeles"), "2026-07-01T10:00:00Z", [], "America/Los_Angeles");
    expect(iso(a.windowStart)).toBe(iso(b.windowStart));
    expect(iso(a.windowEnd)).toBe(iso(b.windowEnd));
  });

  it("AVAILABLE_NOW shows when the current window closes", () => {
    const res = run(fixed("00:00", "America/New_York"), "2026-06-15T15:00:00Z", [], "America/Chicago");
    expect(res.display.nextAvailable).toBeNull();
    expect(res.display.windowEnds?.operator?.localDateTime).toBe("2026-06-16T00:00:00");
    expect(res.display.windowEnds?.user?.localDateTime).toBe("2026-06-15T23:00:00");
  });

  it("an invalid user zone drops only the user display, not the state", () => {
    const res = run(fixed("00:00", "America/New_York"), "2026-06-15T15:00:00Z", [claim("2026-06-15T05:00:00Z")], "Not/AZone");
    expect(res.state).toBe("COLLECTED");
    expect(res.display.nextAvailable?.user).toBeNull();
    expect(res.display.nextAvailable?.operator?.localDateTime).toBe("2026-06-16T00:00:00");
  });
});

describe("ROLLING_FROM_CLAIM", () => {
  it.each<{ name: string; rule: ResetRuleInput; now: string; claims: ClaimRecord[]; state: AvailabilityResult["state"]; next: string | null }>([
    { name: "no prior claim -> available now", rule: rolling(1440), now: "2026-06-15T12:00:00Z", claims: [], state: "AVAILABLE_NOW", next: null },
    { name: "only unconfirmed claims -> available now", rule: rolling(1440), now: "2026-06-15T12:00:00Z", claims: [claim("2026-06-15T11:00:00Z", false)], state: "AVAILABLE_NOW", next: null },
    { name: "within the interval -> upcoming at claim + interval", rule: rolling(1440), now: "2026-06-15T12:00:00Z", claims: [claim("2026-06-15T09:15:00Z")], state: "UPCOMING", next: "2026-06-16T09:15:00.000Z" },
    { name: "exactly at claim + interval -> available", rule: rolling(1440), now: "2026-06-16T09:15:00Z", claims: [claim("2026-06-15T09:15:00Z")], state: "AVAILABLE_NOW", next: null },
    { name: "1 ms before claim + interval -> upcoming", rule: rolling(1440), now: "2026-06-16T09:14:59.999Z", claims: [claim("2026-06-15T09:15:00Z")], state: "UPCOMING", next: "2026-06-16T09:15:00.000Z" },
    { name: "uses the latest confirmed claim", rule: rolling(240), now: "2026-06-15T12:00:00Z", claims: [claim("2026-06-15T01:00:00Z"), claim("2026-06-15T10:00:00Z"), claim("2026-06-15T11:00:00Z", false)], state: "UPCOMING", next: "2026-06-15T14:00:00.000Z" },
    // The interval is elapsed time: across spring-forward, 24 h after 07:00 EST is 08:00 EDT.
    { name: "interval is elapsed time across DST", rule: rolling(1440, "America/New_York"), now: "2026-03-08T10:00:00Z", claims: [claim("2026-03-07T12:00:00Z")], state: "UPCOMING", next: "2026-03-08T12:00:00.000Z" },
    { name: "claims after now are ignored", rule: rolling(1440), now: "2026-06-15T12:00:00Z", claims: [claim("2026-06-15T13:00:00Z")], state: "AVAILABLE_NOW", next: null },
  ])("$name", ({ rule, now, claims, state, next }) => {
    const res = run(rule, now, claims);
    expect(res.state).toBe(state);
    expect(iso(res.nextAvailableAt)).toBe(next);
    expect(res.canScheduleReminder).toBe(state === "UPCOMING");
    expect(res.windowStart).toBeNull();
  });

  it("shows wall-clock values for the elapsed interval in both zones", () => {
    const res = run(rolling(1440, "America/New_York"), "2026-03-08T10:00:00Z", [claim("2026-03-07T12:00:00Z")], "America/Phoenix");
    expect(res.display.nextAvailable?.operator?.localDateTime).toBe("2026-03-08T08:00:00");
    expect(res.display.nextAvailable?.user?.localDateTime).toBe("2026-03-08T05:00:00");
  });

  it("without an operator zone, only the user display is shown", () => {
    const res = run(rolling(60), "2026-06-15T12:00:00Z", [claim("2026-06-15T11:30:00Z")], "America/Denver");
    expect(res.display.nextAvailable?.operator).toBeNull();
    expect(res.display.nextAvailable?.user?.localDateTime).toBe("2026-06-15T06:30:00");
  });
});

describe("UNKNOWN and incomplete rules never guess a time", () => {
  it.each<{ name: string; rule: ResetRuleInput; code: string }>([
    { name: "reset type UNKNOWN", rule: { resetType: "UNKNOWN", resetLocalTime: null, resetTimeZone: null, resetIntervalMinutes: null }, code: "RESET_UNKNOWN" },
    { name: "reset type UNKNOWN ignores stray time fields", rule: { resetType: "UNKNOWN", resetLocalTime: "00:00", resetTimeZone: "America/New_York", resetIntervalMinutes: 1440 }, code: "RESET_UNKNOWN" },
    { name: "FIXED_DAILY without a time (midnight is never assumed)", rule: fixed(null, "America/New_York"), code: "MISSING_RESET_TIME" },
    { name: "FIXED_DAILY without a zone (no shared zone is assumed)", rule: fixed("00:00", null), code: "MISSING_TIMEZONE" },
    { name: "FIXED_DAILY with an invalid zone", rule: fixed("00:00", "Mars/Olympus_Mons"), code: "INVALID_TIMEZONE" },
    { name: "FIXED_DAILY with an invalid time", rule: fixed("25:00", "America/New_York"), code: "INVALID_RESET_TIME" },
    { name: "ROLLING without an interval", rule: rolling(null), code: "MISSING_INTERVAL" },
    { name: "ROLLING with a non-positive interval", rule: rolling(0), code: "MISSING_INTERVAL" },
  ])("$name", ({ rule, code }) => {
    const res = run(rule, "2026-06-15T12:00:00Z", [claim("2026-06-15T05:00:00Z")]);
    expect(res.state).toBe("UNKNOWN");
    expect(res.reason.code).toBe(code);
    expect(res.nextAvailableAt).toBeNull();
    expect(res.windowStart).toBeNull();
    expect(res.windowEnd).toBeNull();
    expect(res.display).toEqual({ nextAvailable: null, windowEnds: null });
    expect(res.canScheduleReminder).toBe(false);
  });
});
