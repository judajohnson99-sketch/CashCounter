import { count, eq, sql } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import { getDb } from "@/db/client";
import {
  affiliateInfo,
  auditLog,
  jurisdictions,
  platforms,
  redemptionRules,
  redemptionRuleSources,
  referralPrograms,
  referralProgramSources,
  rewardRules,
  rewardRuleSources,
  sources,
  stateRules,
  stateRuleSources,
  users,
} from "@/db/schema";
import { computeAvailability } from "@/modules/platforms/domain/availability";
import { evaluatePlatformEligibility, loadStateRules, toResetRuleInput } from "@/modules/platforms/repository";
import { resetDb } from "../helpers";

beforeEach(resetDb);

const now = new Date("2026-06-01T12:00:00Z");
const verifiedAt = new Date("2026-05-20T00:00:00Z");

/** A fictional platform, built entirely from rows: no code changes are needed to add one. */
async function seedFictionalPlatform(slug = "example-sweeps") {
  const db = getDb();
  const [p] = await db
    .insert(platforms)
    .values({ slug, name: "Example Sweeps", officialUrl: `https://${slug}.example.test` })
    .returning();
  const [rules, law] = await db
    .insert(sources)
    .values([
      { url: `https://${slug}.example.test/rules`, type: "OFFICIAL_RULES", title: "Official rules" },
      { url: `https://regulator.example.test/${slug}`, type: "REGULATOR", title: "Regulator notice" },
    ])
    .returning();
  return { platform: p!, rulesSource: rules!, lawSource: law! };
}

async function addStateRule(values: typeof stateRules.$inferInsert, sourceIds: string[]) {
  const db = getDb();
  const [r] = await db.insert(stateRules).values(values).returning();
  if (sourceIds.length) await db.insert(stateRuleSources).values(sourceIds.map((sourceId) => ({ recordId: r!.id, sourceId })));
  return r!;
}

describe("migrations", () => {
  it("seed exactly 50 states plus DC", async () => {
    const db = getDb();
    const rows = await db.select().from(jurisdictions);
    expect(rows).toHaveLength(51);
    expect(rows.filter((r) => r.kind === "STATE")).toHaveLength(50);
    expect(rows.find((r) => r.code === "DC")).toMatchObject({ name: "District of Columbia", kind: "DISTRICT" });
  });
});

describe("constraints", () => {
  it("refuses to store OUTDATED (it is derived at read time)", async () => {
    const { platform } = await seedFictionalPlatform();
    await expect(
      getDb().execute(sql`INSERT INTO state_rules (platform_id, jurisdiction_code, check_type, status, origin, verification_status)
        VALUES (${platform.id}, 'NJ', 'REGISTRATION', 'AVAILABLE', 'OPERATOR', 'OUTDATED')`),
    ).rejects.toThrow();
  });

  it("requires last_verified_at for VERIFIED rows", async () => {
    const { platform } = await seedFictionalPlatform();
    await expect(
      getDb().insert(stateRules).values({
        platformId: platform.id, jurisdictionCode: "NJ", checkType: "REGISTRATION", status: "AVAILABLE", origin: "OPERATOR",
        verificationStatus: "VERIFIED",
      }),
    ).rejects.toThrow();
  });

  it("rejects unknown jurisdictions", async () => {
    const { platform } = await seedFictionalPlatform();
    await expect(
      getDb().insert(stateRules).values({ platformId: platform.id, jurisdictionCode: "ZZ", checkType: "REGISTRATION", status: "AVAILABLE", origin: "OPERATOR" }),
    ).rejects.toThrow();
  });

  it.each([
    { name: "FIXED_DAILY without a timezone", v: { resetType: "FIXED_DAILY" as const, resetLocalTime: "00:00" } },
    { name: "FIXED_DAILY without a time", v: { resetType: "FIXED_DAILY" as const, resetTimezone: "America/New_York" } },
    { name: "ROLLING without an interval", v: { resetType: "ROLLING_FROM_CLAIM" as const } },
    { name: "UNKNOWN with a guessed time", v: { resetType: "UNKNOWN" as const, resetLocalTime: "00:00", resetTimezone: "America/New_York" } },
    { name: "min above max", v: { resetType: "UNKNOWN" as const, amountMin: "5", amountMax: "1" } },
    { name: "negative amount", v: { resetType: "UNKNOWN" as const, amountMin: "-1" } },
  ])("reward rule rejects $name", async ({ v }) => {
    const { platform } = await seedFictionalPlatform();
    await expect(
      getDb().insert(rewardRules).values({
        platformId: platform.id, rewardType: "DAILY_BONUS", currencyCode: "XC", currencyName: "Example Coins", availabilityClass: "GUARANTEED", ...v,
      }),
    ).rejects.toThrow();
  });

  it("stores amounts as exact decimals and reset fields without loss", async () => {
    const { platform } = await seedFictionalPlatform();
    const [r] = await getDb().insert(rewardRules).values({
      platformId: platform.id, rewardType: "DAILY_BONUS", currencyCode: "XC", currencyName: "Example Coins", availabilityClass: "GUARANTEED",
      amountMin: "0.1000", amountMax: "0.3000", resetType: "FIXED_DAILY", resetLocalTime: "02:30", resetTimezone: "America/Phoenix", frequency: "DAILY",
    }).returning();
    expect(r!.amountMin).toBe("0.1000");
    expect(r!.amountMax).toBe("0.3000");
    expect(r!.resetLocalTime).toBe("02:30:00");
    const availability = computeAvailability({ rule: toResetRuleInput(r!), claims: [], userTimeZone: "America/New_York", now });
    expect(availability.state).toBe("AVAILABLE_NOW");
    expect(availability.windowStart?.toISOString()).toBe("2026-06-01T09:30:00.000Z");
  });
});

describe("provenance and eligibility from the database", () => {
  it("loads rules with sources and evaluates them; UNKNOWN where no row exists", async () => {
    const { platform, rulesSource, lawSource } = await seedFictionalPlatform();
    await addStateRule({ platformId: platform.id, jurisdictionCode: "NJ", checkType: "REGISTRATION", status: "AVAILABLE", origin: "OPERATOR", verificationStatus: "VERIFIED", lastVerifiedAt: verifiedAt }, [rulesSource.id]);
    await addStateRule({ platformId: platform.id, jurisdictionCode: "NJ", checkType: "SWEEPSTAKES", status: "AVAILABLE", origin: "OPERATOR", verificationStatus: "VERIFIED", lastVerifiedAt: verifiedAt }, [rulesSource.id]);
    const law = await addStateRule({ platformId: platform.id, jurisdictionCode: "NJ", checkType: "SWEEPSTAKES", status: "RESTRICTED", origin: "STATE_LAW", verificationStatus: "VERIFIED", lastVerifiedAt: verifiedAt }, [lawSource.id, rulesSource.id]);
    await addStateRule({ platformId: platform.id, jurisdictionCode: "NY", checkType: "REGISTRATION", status: "RESTRICTED", origin: "OPERATOR" }, [rulesSource.id]);

    const loaded = await loadStateRules(getDb(), platform.id, "NJ");
    expect(loaded).toHaveLength(3);
    expect(loaded.find((r) => r.id === law.id)?.sources.map((s) => s.url).sort()).toEqual([lawSource.url, rulesSource.url].sort());

    const res = await evaluatePlatformEligibility(getDb(), { platformId: platform.id, jurisdictionCode: "NJ", now, staleAfterDays: 90 });
    expect(res.checks.REGISTRATION.status).toBe("AVAILABLE");
    expect(res.checks.SWEEPSTAKES).toMatchObject({ status: "RESTRICTED", origins: ["STATE_LAW"], ruleIds: [law.id] });
    expect(res.checks.REDEMPTION.status).toBe("UNKNOWN");
    expect(res.overall).toBe("UNKNOWN");
    expect(res.overallReason.code).toBe("NOTHING_KNOWN_BEYOND_REGISTRATION");

    const ny = await evaluatePlatformEligibility(getDb(), { platformId: platform.id, jurisdictionCode: "NY", now, staleAfterDays: 90 });
    expect(ny.overall).toBe("RESTRICTED");
    expect(ny.stale).toBe(true); // never verified
  });

  it("deriving OUTDATED at read time leaves the stored status untouched", async () => {
    const { platform, rulesSource } = await seedFictionalPlatform();
    const old = new Date("2025-01-01T00:00:00Z");
    const r = await addStateRule({ platformId: platform.id, jurisdictionCode: "TX", checkType: "REGISTRATION", status: "AVAILABLE", origin: "OPERATOR", verificationStatus: "VERIFIED", lastVerifiedAt: old }, [rulesSource.id]);
    const res = await evaluatePlatformEligibility(getDb(), { platformId: platform.id, jurisdictionCode: "TX", now, staleAfterDays: 90 });
    expect(res.checks.REGISTRATION.verificationStatus).toBe("OUTDATED");
    expect(res.checks.REGISTRATION.status).toBe("AVAILABLE");
    const stored = await getDb().query.stateRules.findFirst({ where: eq(stateRules.id, r.id) });
    expect(stored?.verificationStatus).toBe("VERIFIED");
  });

  it("deleting a platform cascades to its rules and source links but keeps sources and audit history", async () => {
    const db = getDb();
    const { platform, rulesSource } = await seedFictionalPlatform();
    const other = await seedFictionalPlatform("other-sweeps");
    await addStateRule({ platformId: platform.id, jurisdictionCode: "CA", checkType: "REGISTRATION", status: "AVAILABLE", origin: "OPERATOR" }, [rulesSource.id]);
    const [rw] = await db.insert(rewardRules).values({ platformId: platform.id, rewardType: "DAILY_BONUS", currencyCode: "XC", currencyName: "Example Coins", availabilityClass: "GUARANTEED" }).returning();
    await db.insert(rewardRuleSources).values({ recordId: rw!.id, sourceId: rulesSource.id });
    const [rd] = await db.insert(redemptionRules).values({ platformId: platform.id, currencyCode: "XC", minCashRedemption: "100", usdValuePerUnit: null }).returning();
    await db.insert(redemptionRuleSources).values({ recordId: rd!.id, sourceId: rulesSource.id });
    const [rf] = await db.insert(referralPrograms).values({ platformId: platform.id, termsUrl: "https://example-sweeps.example.test/referral" }).returning();
    await db.insert(referralProgramSources).values({ recordId: rf!.id, sourceId: rulesSource.id });
    await db.insert(affiliateInfo).values({ platformId: platform.id, affiliateUrl: "https://partner.example.test/x" });
    await db.insert(auditLog).values({ entityType: "platform", entityId: platform.id, field: "name", previousValue: null, newValue: "Example Sweeps", editorLabel: "cli", sourceId: rulesSource.id });

    await db.delete(platforms).where(eq(platforms.id, platform.id));

    for (const t of [stateRules, rewardRules, redemptionRules, referralPrograms, affiliateInfo]) {
      expect((await db.select({ n: count() }).from(t).where(eq(t.platformId, platform.id)))[0]?.n).toBe(0);
    }
    for (const t of [stateRuleSources, rewardRuleSources, redemptionRuleSources, referralProgramSources]) {
      expect((await db.select({ n: count() }).from(t))[0]?.n).toBe(0);
    }
    expect((await db.select({ n: count() }).from(sources))[0]?.n).toBe(4);
    expect((await db.select({ n: count() }).from(auditLog))[0]?.n).toBe(1);
    expect(await db.query.platforms.findFirst({ where: eq(platforms.id, other.platform.id) })).toBeDefined();
  });

  it("a source still cited by a rule cannot be deleted", async () => {
    const { platform, rulesSource } = await seedFictionalPlatform();
    await addStateRule({ platformId: platform.id, jurisdictionCode: "CA", checkType: "REGISTRATION", status: "AVAILABLE", origin: "OPERATOR" }, [rulesSource.id]);
    await expect(getDb().delete(sources).where(eq(sources.id, rulesSource.id))).rejects.toThrow();
  });

  it("audit log keeps the editor label when the editor's account is deleted", async () => {
    const db = getDb();
    const [u] = await db.insert(users).values({ email: "editor@example.com", passwordHash: "x", ageConfirmedAt: now }).returning();
    await db.insert(auditLog).values({ entityType: "state_rule", entityId: "abc", field: "status", previousValue: "AVAILABLE", newValue: "RESTRICTED", editorUserId: u!.id, editorLabel: "editor@example.com" });
    await db.delete(users).where(eq(users.id, u!.id));
    const [row] = await db.select().from(auditLog);
    expect(row).toMatchObject({ editorUserId: null, editorLabel: "editor@example.com", previousValue: "AVAILABLE", newValue: "RESTRICTED" });
  });
});
