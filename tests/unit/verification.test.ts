import { describe, expect, it } from "vitest";
import { DEFAULT_STALE_AFTER_DAYS, effectiveVerificationStatus, isStale } from "@/modules/platforms/domain/verification";
import type { StoredVerificationStatus } from "@/modules/platforms/domain/types";

const now = new Date("2026-06-01T12:00:00Z");
const daysAgo = (d: number, extraMs = 0) => new Date(now.getTime() - d * 86_400_000 - extraMs);

describe("isStale", () => {
  it.each([
    { name: "never verified", last: null, days: 90, stale: true },
    { name: "verified today", last: daysAgo(0), days: 90, stale: false },
    { name: "exactly at the threshold", last: daysAgo(90), days: 90, stale: false },
    { name: "1 ms past the threshold", last: daysAgo(90, 1), days: 90, stale: true },
    { name: "custom 30-day threshold", last: daysAgo(31), days: 30, stale: true },
    { name: "verified in the future (clock skew) is not stale", last: new Date(now.getTime() + 60_000), days: 90, stale: false },
  ])("$name", ({ last, days, stale }) => {
    expect(isStale(last, now, days)).toBe(stale);
  });

  it("defaults to 90 days", () => {
    expect(DEFAULT_STALE_AFTER_DAYS).toBe(90);
    expect(isStale(daysAgo(91), now)).toBe(true);
    expect(isStale(daysAgo(89), now)).toBe(false);
  });
});

describe("effectiveVerificationStatus", () => {
  it.each<{ stored: StoredVerificationStatus; last: Date | null; expected: string }>([
    { stored: "VERIFIED", last: daysAgo(10), expected: "VERIFIED" },
    { stored: "VERIFIED", last: daysAgo(120), expected: "OUTDATED" },
    { stored: "PARTIALLY_VERIFIED", last: daysAgo(120), expected: "OUTDATED" },
    { stored: "THIRD_PARTY_REPORTED", last: daysAgo(120), expected: "OUTDATED" },
    { stored: "ACCOUNT_DEPENDENT", last: daysAgo(5), expected: "ACCOUNT_DEPENDENT" },
    // Never verified is UNVERIFIED, not OUTDATED: there is no verification to age.
    { stored: "UNVERIFIED", last: null, expected: "UNVERIFIED" },
    { stored: "THIRD_PARTY_REPORTED", last: null, expected: "THIRD_PARTY_REPORTED" },
  ])("$stored verified $last -> $expected", ({ stored, last, expected }) => {
    expect(effectiveVerificationStatus(stored, last, now, 90)).toBe(expected);
  });

  it("never mutates the stored value it is given", () => {
    const row = { verificationStatus: "VERIFIED" as const, lastVerifiedAt: daysAgo(200) };
    effectiveVerificationStatus(row.verificationStatus, row.lastVerifiedAt, now, 90);
    expect(row.verificationStatus).toBe("VERIFIED");
  });
});
