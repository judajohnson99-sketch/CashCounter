import { describe, expect, it } from "vitest";
import {
  decideRateLimit,
  isExpired,
  passwordResetExpiry,
  SESSION_TTL_MS,
  sessionExpiry,
  shouldRenewSession,
} from "@/modules/auth/domain/policy";
import { generateToken, hashToken, safeEqual } from "@/modules/auth/domain/tokens";

const now = new Date("2026-01-01T00:00:00Z");
const DAY = 86_400_000;

describe("session policy", () => {
  it("expires 30 days out", () => {
    expect(sessionExpiry(now).getTime() - now.getTime()).toBe(SESSION_TTL_MS);
  });
  it("treats the expiry instant itself as expired", () => {
    expect(isExpired(now, now)).toBe(true);
    expect(isExpired(new Date(now.getTime() + 1), now)).toBe(false);
  });
  it("renews only when under 15 days remain and not expired", () => {
    expect(shouldRenewSession(new Date(now.getTime() + 20 * DAY), now)).toBe(false);
    expect(shouldRenewSession(new Date(now.getTime() + 10 * DAY), now)).toBe(true);
    expect(shouldRenewSession(new Date(now.getTime() - 1), now)).toBe(false);
  });
  it("reset links last one hour", () => {
    expect(passwordResetExpiry(now).getTime() - now.getTime()).toBe(3_600_000);
  });
});

describe("decideRateLimit", () => {
  const rule = { name: "t", limit: 3, windowMs: 60_000 };
  it("allows up to the limit and blocks after", () => {
    expect(decideRateLimit(rule, { windowStart: now, count: 3 }, now)).toMatchObject({ allowed: true, remaining: 0 });
    expect(decideRateLimit(rule, { windowStart: now, count: 4 }, now)).toMatchObject({ allowed: false, remaining: 0 });
  });
  it("reports seconds until the window resets, at least 1", () => {
    const d = decideRateLimit(rule, { windowStart: now, count: 4 }, new Date(now.getTime() + 15_500));
    expect(d.retryAfterSeconds).toBe(45);
    expect(decideRateLimit(rule, { windowStart: now, count: 4 }, new Date(now.getTime() + 60_000)).retryAfterSeconds).toBe(1);
  });
});

describe("tokens", () => {
  it("generates distinct url-safe tokens of 256 bits", () => {
    const a = generateToken();
    expect(a).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(generateToken()).not.toBe(a);
  });
  it("hashes deterministically with sha256 hex", () => {
    expect(hashToken("abc")).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
  });
  it("compares safely", () => {
    expect(safeEqual("abc", "abc")).toBe(true);
    expect(safeEqual("abc", "abd")).toBe(false);
    expect(safeEqual("abc", "abcd")).toBe(false);
  });
});
