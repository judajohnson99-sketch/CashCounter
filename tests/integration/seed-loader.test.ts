import path from "node:path";
import { count, eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import { getDb } from "@/db/client";
import {
  jurisdictions,
  platforms,
  platformSources,
  redemptionRules,
  redemptionRuleSources,
  referralPrograms,
  rewardRules,
  rewardRuleSources,
  sources,
  stateRules,
  stateRuleSources,
} from "@/db/schema";
import { CHECK_TYPES } from "@/modules/platforms/domain/types";
import { evaluatePlatformEligibility } from "@/modules/platforms/repository";
import { loadSeedDirectory, readSeedDirectory } from "@/modules/platforms/seed-loader";
import { resetDb } from "../helpers";

beforeEach(resetDb);

const FIXTURES = path.resolve(import.meta.dirname, "../fixtures/seed");
const REAL = path.resolve(import.meta.dirname, "../../db/seed/platforms");
const now = new Date("2026-12-16T18:00:00Z");

async function counts() {
  const db = getDb();
  const tables = { platforms, sources, platformSources, rewardRules, rewardRuleSources, redemptionRules, redemptionRuleSources, stateRules, stateRuleSources, referralPrograms };
  const out: Record<string, number> = {};
  for (const [k, t] of Object.entries(tables)) out[k] = (await db.select({ n: count() }).from(t))[0]!.n;
  return out;
}

describe("seed loader", () => {
  it("is idempotent: a second run creates no duplicates and keeps ids", async () => {
    const db = getDb();
    await loadSeedDirectory(db, FIXTURES);
    const first = await counts();
    const ids1 = (await db.select({ id: rewardRules.id }).from(rewardRules)).map((r) => r.id).sort();
    await loadSeedDirectory(db, FIXTURES);
    expect(await counts()).toEqual(first);
    expect((await db.select({ id: rewardRules.id }).from(rewardRules)).map((r) => r.id).sort()).toEqual(ids1);
    expect(first).toMatchObject({ platforms: 1, sources: 3, rewardRules: 2, stateRules: 2, referralPrograms: 1, redemptionRules: 1 });
  });

  it("updates changed fields in place and keeps admin-added rows", async () => {
    const db = getDb();
    const [seed] = await readSeedDirectory(FIXTURES);
    const { loadSeedPlatform } = await import("@/modules/platforms/seed-loader");
    await loadSeedPlatform(db, seed!);
    const [p] = await db.select().from(platforms).where(eq(platforms.slug, "example-sweeps"));
    await db.insert(stateRules).values({ platformId: p!.id, jurisdictionCode: "TX", checkType: "REGISTRATION", status: "AVAILABLE", origin: "OPERATOR" });
    const summary = await loadSeedPlatform(db, { ...seed!, name: "Example Sweeps Renamed" });
    expect(summary.unmanaged).toBe(1);
    const [p2] = await db.select().from(platforms).where(eq(platforms.slug, "example-sweeps"));
    expect(p2!.id).toBe(p!.id);
    expect(p2!.name).toBe("Example Sweeps Renamed");
    expect((await db.select({ n: count() }).from(stateRules))[0]!.n).toBe(3);
  });

  it("real seed data: loads twice without duplicates and the eligibility engine runs for every platform and jurisdiction", async () => {
    const db = getDb();
    await loadSeedDirectory(db, REAL);
    const first = await counts();
    await loadSeedDirectory(db, REAL);
    expect(await counts()).toEqual(first);

    const allPlatforms = await db.select().from(platforms);
    const codes = (await db.select({ code: jurisdictions.code }).from(jurisdictions)).map((j) => j.code);
    expect(codes).toHaveLength(51);
    for (const p of allPlatforms) {
      const rowCodes = new Set((await db.select({ c: stateRules.jurisdictionCode }).from(stateRules).where(eq(stateRules.platformId, p.id))).map((r) => r.c));
      for (const code of codes) {
        const r = await evaluatePlatformEligibility(db, { platformId: p.id, jurisdictionCode: code, now, staleAfterDays: 90 });
        if (!rowCodes.has(code)) {
          expect(r.overall, `${p.slug} ${code}`).toBe("UNKNOWN");
          for (const c of CHECK_TYPES) expect(r.checks[c].status).toBe("UNKNOWN");
        }
        if (r.overall === "AVAILABLE") for (const c of CHECK_TYPES) expect(r.checks[c].status).toBe("AVAILABLE");
      }
    }
  });
});
