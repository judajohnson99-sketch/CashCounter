import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { compareDecimal, parseSeedPlatform, seedPlatformSchema } from "@/modules/platforms/domain/seed-schema";
import { seedRecordId } from "@/modules/platforms/seed-loader";

/* eslint-disable @typescript-eslint/no-explicit-any -- tests mutate arbitrary JSON paths */
const fixture = (): Record<string, any> =>
  JSON.parse(readFileSync(path.resolve(import.meta.dirname, "../fixtures/seed/example-sweeps.json"), "utf8"));
/* eslint-enable @typescript-eslint/no-explicit-any */

function issues(json: unknown): string[] {
  const r = seedPlatformSchema.safeParse(json);
  return r.success ? [] : r.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`);
}

describe("seed schema", () => {
  it("accepts the fixture and fills defaults", () => {
    const p = parseSeedPlatform(fixture(), "fixture");
    expect(p.rewardRules[1]!.resetType).toBe("UNKNOWN");
    expect(p.rewardRules[1]!.amountMin).toBeNull();
  });

  it("rejects amounts given as JSON numbers", () => {
    const f = fixture();
    f.rewardRules[0].amountMin = 0.3;
    expect(issues(f).join()).toMatch(/rewardRules\.0\.amountMin/);
  });

  it("rejects VERIFIED without a date", () => {
    const f = fixture();
    delete f.rewardRules[0].lastVerifiedAt;
    expect(issues(f).join()).toMatch(/VERIFIED needs lastVerifiedAt/);
  });

  it("rejects VERIFIED backed only by third-party sources", () => {
    const f = fixture();
    f.rewardRules[0].sources = ["blog"];
    expect(issues(f).join()).toMatch(/official or regulator source/);
  });

  it("rejects THIRD_PARTY_REPORTED without a third-party source", () => {
    const f = fixture();
    f.rewardRules[1].sources = ["rules"];
    expect(issues(f).join()).toMatch(/third-party or news source/);
  });

  it("rejects a record without sources and unknown source keys", () => {
    const f = fixture();
    f.redemptionRules[0].sources = [];
    f.rewardRules[0].sources = ["nope"];
    const all = issues(f).join();
    expect(all).toMatch(/at least one source/);
    expect(all).toMatch(/unknown source key nope/);
  });

  it("rejects STATE_LAW rows without a regulator source", () => {
    const f = fixture();
    f.stateRules[0].sources = ["rules"];
    expect(issues(f).join()).toMatch(/STATE_LAW rows must cite a REGULATOR source/);
  });

  it("rejects stored UNKNOWN state rows (absence of a row is UNKNOWN)", () => {
    const f = fixture();
    f.stateRules[1].status = "UNKNOWN";
    expect(issues(f).join()).toMatch(/stateRules\.1\.status/);
  });

  it("rejects reset fields that do not match the reset type", () => {
    const f = fixture();
    f.rewardRules[1].resetLocalTime = "00:00";
    expect(issues(f).join()).toMatch(/reset fields do not match resetType UNKNOWN/);
    const g = fixture();
    g.rewardRules[0] = { ...g.rewardRules[0], resetType: "FIXED_DAILY", resetIntervalMinutes: null, resetLocalTime: "09:00", resetTimezone: "Mars/Olympus" };
    expect(issues(g).join()).toMatch(/not an IANA zone/);
  });

  it("rejects duplicate keys, unknown fields and non-https urls", () => {
    const f = fixture();
    f.stateRules[1].key = "wa-law";
    f.rewardRules[0].guessed = true;
    f.officialUrl = "http://insecure.example.test";
    const all = issues(f).join();
    expect(all).toMatch(/duplicate key wa-law/);
    expect(all).toMatch(/guessed/);
    expect(all).toMatch(/officialUrl/);
  });

  it("compares decimals exactly", () => {
    expect(compareDecimal("10", "9.9999")).toBe(1);
    expect(compareDecimal("0.30", "0.3")).toBe(0);
    expect(compareDecimal("007.5", "7.25")).toBe(1);
    expect(compareDecimal("1.0", "1.01")).toBe(-1);
  });

  it("derives stable record ids", () => {
    const a = seedRecordId("example-sweeps", "reward", "daily-login");
    expect(a).toBe(seedRecordId("example-sweeps", "reward", "daily-login"));
    expect(a).not.toBe(seedRecordId("example-sweeps", "reward", "mail-in"));
    expect(a).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  });
});
