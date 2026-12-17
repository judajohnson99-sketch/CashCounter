import { describe, expect, it } from "vitest";
import {
  describeReset,
  formatAmountRange,
  formatInstant,
  monogram,
  monogramHue,
  NOT_CONFIRMED,
  safeExternalUrl,
  trimDecimal,
} from "@/modules/tracking/domain/display";
import {
  DUPLICATE_CLAIM_WINDOW_MS,
  isDuplicateClaim,
  isTrackableReward,
  latestBalances,
  orderPlatforms,
} from "@/modules/tracking/domain/directory";
import { recordBalanceInput, updateProfileInput } from "@/modules/tracking/domain/validation";
import { setAffiliateInput } from "@/modules/tracking/domain/affiliate";

describe("amount display", () => {
  it("trims trailing zeros without float math", () => {
    expect(trimDecimal("2.5000")).toBe("2.5");
    expect(trimDecimal("5.0000")).toBe("5");
    expect(trimDecimal("10")).toBe("10");
    expect(trimDecimal("0.0001")).toBe("0.0001");
    expect(trimDecimal("123456789012.1234")).toBe("123456789012.1234");
    expect(trimDecimal(null)).toBeNull();
    expect(trimDecimal("abc")).toBeNull();
  });

  it("never shows an unknown amount as zero", () => {
    expect(formatAmountRange(null, null, "SC")).toBe("Amount not confirmed");
    expect(formatAmountRange(null, "2.5000", "SC")).toBe("Up to 2.5 SC");
    expect(formatAmountRange("5.0000", "5.0000", "SC")).toBe("5 SC");
    expect(formatAmountRange("1", "3", "SC")).toBe("1–3 SC");
    expect(formatAmountRange("1", null, "GC")).toBe("At least 1 GC");
    expect(NOT_CONFIRMED).toBe("Not confirmed");
  });
});

describe("safeExternalUrl", () => {
  it("allows only http(s) links without credentials", () => {
    expect(safeExternalUrl("https://example.com/terms")).toBe("https://example.com/terms");
    expect(safeExternalUrl("http://example.com")).toBe("http://example.com/");
    expect(safeExternalUrl("javascript:alert(1)")).toBeNull();
    expect(safeExternalUrl("data:text/html,hi")).toBeNull();
    expect(safeExternalUrl("https://user:pw@example.com")).toBeNull();
    expect(safeExternalUrl("not a url")).toBeNull();
    expect(safeExternalUrl(null)).toBeNull();
  });
});

describe("monogram tiles", () => {
  it("builds initials from the name", () => {
    expect(monogram("Example Casino")).toBe("EC");
    expect(monogram("example")).toBe("EX");
    expect(monogram("  ")).toBe("?");
  });
  it("gives each slug a stable hue", () => {
    expect(monogramHue("abc")).toBe(monogramHue("abc"));
    expect(monogramHue("abc")).toBeGreaterThanOrEqual(0);
    expect(monogramHue("abc")).toBeLessThan(360);
  });
});

describe("directory order", () => {
  const items = [
    { name: "Zeta", eligibility: "AVAILABLE" as const },
    { name: "alpha", eligibility: "RESTRICTED" as const },
    { name: "Beta", eligibility: "UNKNOWN" as const },
    { name: "Gamma", eligibility: "PARTIALLY_AVAILABLE" as const },
    { name: "Delta", eligibility: "AVAILABLE" as const },
  ];

  it("puts available first and restricted last, then sorts by name", () => {
    expect(orderPlatforms(items).map((i) => i.name)).toEqual(["Delta", "Zeta", "Gamma", "Beta", "alpha"]);
  });

  it("sorts by name only when no state is chosen", () => {
    const none = items.map((i) => ({ ...i, eligibility: null }));
    expect(orderPlatforms(none).map((i) => i.name)).toEqual(["alpha", "Beta", "Delta", "Gamma", "Zeta"]);
  });

  it("ignores any sponsorship data on the items", () => {
    const sponsored = items.map((i, n) => ({ ...i, affiliateUrl: n === 1 ? "https://aff.example" : null }));
    expect(orderPlatforms(sponsored).map((i) => i.name)).toEqual(orderPlatforms(items).map((i) => i.name));
  });

  it("does not mutate its input", () => {
    const copy = [...items];
    orderPlatforms(items);
    expect(items).toEqual(copy);
  });
});

describe("claims", () => {
  it("tracks only active daily rewards", () => {
    expect(isTrackableReward({ rewardType: "DAILY_BONUS", active: true })).toBe(true);
    expect(isTrackableReward({ rewardType: "DAILY_BONUS", active: false })).toBe(false);
    expect(isTrackableReward({ rewardType: "MAIL_IN_REQUEST", active: true })).toBe(false);
  });

  it("treats a repeat mark within a minute as a duplicate", () => {
    const now = new Date("2026-12-17T12:00:00Z");
    expect(isDuplicateClaim(null, now)).toBe(false);
    expect(isDuplicateClaim(new Date(now.getTime() - 1000), now)).toBe(true);
    expect(isDuplicateClaim(new Date(now.getTime() - DUPLICATE_CLAIM_WINDOW_MS), now)).toBe(false);
  });
});

describe("balances recorded by the user", () => {
  it("keeps the newest entry per currency", () => {
    const e = (c: string, amount: string, iso: string) => ({ currencyCode: c, amount, recordedAt: new Date(iso) });
    const out = latestBalances([
      e("SC", "10", "2026-12-01T00:00:00Z"),
      e("GC", "5000", "2026-12-02T00:00:00Z"),
      e("SC", "12.5", "2026-12-03T00:00:00Z"),
      e("SC", "11", "2026-12-02T00:00:00Z"),
    ]);
    expect(out.map((b) => `${b.currencyCode}=${b.amount}`)).toEqual(["GC=5000", "SC=12.5"]);
  });

  it("accepts decimal strings and rejects floats, negatives and junk", () => {
    const ok = (amount: unknown) =>
      recordBalanceInput.safeParse({ platformId: "6f1c2b9e-1d2a-4c3b-8e4f-5a6b7c8d9e0f", currencyCode: "sc", amount }).success;
    expect(ok("12")).toBe(true);
    expect(ok("12.5")).toBe(true);
    expect(ok("0")).toBe(true);
    expect(ok("12.12345")).toBe(false);
    expect(ok("-1")).toBe(false);
    expect(ok("1e3")).toBe(false);
    expect(ok("01")).toBe(false);
    expect(ok(12.5)).toBe(false);
    const parsed = recordBalanceInput.parse({ platformId: "6f1c2b9e-1d2a-4c3b-8e4f-5a6b7c8d9e0f", currencyCode: " sc ", amount: "3" });
    expect(parsed.currencyCode).toBe("SC");
  });
});

describe("profile input", () => {
  it("accepts a state code and an IANA zone, or nulls", () => {
    expect(updateProfileInput.parse({ homeState: "ny", timeZone: "America/New_York" })).toEqual({
      homeState: "NY",
      timeZone: "America/New_York",
    });
    expect(updateProfileInput.parse({ homeState: null, timeZone: null })).toEqual({ homeState: null, timeZone: null });
  });

  it("rejects unknown zones, offsets-as-names and extra fields", () => {
    expect(updateProfileInput.safeParse({ homeState: "NY", timeZone: "Mars/Olympus" }).success).toBe(false);
    expect(updateProfileInput.safeParse({ homeState: "NEW", timeZone: null }).success).toBe(false);
    expect(updateProfileInput.safeParse({ homeState: "NY", timeZone: null, role: "admin" }).success).toBe(false);
  });
});

describe("describeReset", () => {
  it("describes only documented resets", () => {
    const base = { resetLocalTime: null, resetTimezone: null, resetIntervalMinutes: null };
    expect(describeReset({ ...base, resetType: "FIXED_DAILY", resetLocalTime: "00:00:00", resetTimezone: "America/New_York" })).toBe(
      "Resets daily at 00:00 (America/New_York)",
    );
    expect(describeReset({ ...base, resetType: "ROLLING_FROM_CLAIM", resetIntervalMinutes: 1440 })).toBe("Available again 24 hours after you collect");
    expect(describeReset({ ...base, resetType: "ROLLING_FROM_CLAIM", resetIntervalMinutes: 90 })).toBe("Available again 90 minutes after you collect");
    expect(describeReset({ ...base, resetType: "UNKNOWN" })).toBe("Reset time not confirmed");
    expect(describeReset({ ...base, resetType: "FIXED_DAILY", resetLocalTime: "00:00:00" })).toBe("Reset time not confirmed");
  });
});

describe("formatInstant", () => {
  it("formats in the given zone and names it, falling back to UTC", () => {
    expect(formatInstant("2026-12-17T05:00:00.000Z", "America/New_York")).toMatch(/Dec 17, 2026.*12:00\sAM EST/);
    expect(formatInstant("2026-12-17T05:00:00.000Z", null)).toMatch(/5:00\sAM UTC/);
    expect(formatInstant("2026-07-01T12:00:00.000Z", "America/New_York", { dateOnly: true })).toBe("Jul 1, 2026");
    expect(formatInstant(null, "UTC")).toBe("Not confirmed");
  });
});

describe("affiliate link input", () => {
  const base = { slug: "some-platform", affiliateUrl: "https://partner.example/ref?id=1", termsUrl: null, partnerName: null };
  it("requires https without credentials and a sponsored disclosure", () => {
    expect(setAffiliateInput.parse(base).disclosureLabel).toBe("Sponsored");
    expect(setAffiliateInput.safeParse({ ...base, affiliateUrl: "http://partner.example" }).success).toBe(false);
    expect(setAffiliateInput.safeParse({ ...base, affiliateUrl: "javascript:alert(1)" }).success).toBe(false);
    expect(setAffiliateInput.safeParse({ ...base, affiliateUrl: "https://a:b@partner.example" }).success).toBe(false);
    expect(setAffiliateInput.safeParse({ ...base, disclosureLabel: "Recommended" }).success).toBe(false);
    expect(setAffiliateInput.safeParse({ ...base, disclosureLabel: "Affiliate link" }).success).toBe(true);
  });
});
