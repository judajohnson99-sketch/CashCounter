import { createHash } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { and, eq, inArray, notInArray, sql } from "drizzle-orm";
import type { Db } from "@/db/client";
import {
  platforms,
  platformSources,
  redemptionRules,
  redemptionRuleSources,
  referralPrograms,
  referralProgramSources,
  rewardRules,
  rewardRuleSources,
  sources,
  stateRules,
  stateRuleSources,
} from "@/db/schema";
import { parseSeedPlatform, type SeedPlatform } from "./domain/seed-schema";

/**
 * Loads platform seed files into the database. Idempotent:
 *  - platforms upsert by slug, sources upsert by url;
 *  - child records get a deterministic id derived from (slug, section, key), so a re-run updates
 *    the same rows instead of inserting new ones;
 *  - source links of seeded records are replaced to match the file.
 * Rows on a seeded platform that are not in its file (for example, added by an admin later) are
 * never deleted; they are counted and reported as `unmanaged`.
 */

export interface SeedSummary {
  slug: string;
  rewardRules: number;
  redemptionRules: number;
  stateRules: number;
  referralPrograms: number;
  sources: number;
  unmanaged: number;
}

/** RFC 4122 version-5-shaped UUID from a name (SHA-1, fixed namespace). Deterministic. */
export function seedRecordId(slug: string, section: string, key: string): string {
  const h = createHash("sha1").update(`sweeprewards-seed:${slug}:${section}:${key}`).digest();
  h[6] = (h[6]! & 0x0f) | 0x50;
  h[8] = (h[8]! & 0x3f) | 0x80;
  const hex = h.subarray(0, 16).toString("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
}

export async function readSeedDirectory(dir: string): Promise<SeedPlatform[]> {
  const files = (await readdir(dir)).filter((f) => f.endsWith(".json")).sort();
  const out: SeedPlatform[] = [];
  for (const f of files) {
    const json: unknown = JSON.parse(await readFile(path.join(dir, f), "utf8"));
    const p = parseSeedPlatform(json, f);
    if (`${p.slug}.json` !== f) throw new Error(`Seed file ${f} must be named after its slug (${p.slug}.json)`);
    out.push(p);
  }
  const slugs = new Set<string>();
  for (const p of out) {
    if (slugs.has(p.slug)) throw new Error(`Duplicate slug ${p.slug}`);
    slugs.add(p.slug);
  }
  return out;
}

const toDate = (s: string | null) => (s === null ? null : new Date(s));

type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];
type LinkTable = typeof rewardRuleSources;
/** All four link tables share the property names recordId/sourceId; only SQL column names differ. */
const asLink = (t: typeof rewardRuleSources | typeof redemptionRuleSources | typeof stateRuleSources | typeof referralProgramSources) =>
  t as unknown as LinkTable;
type ProvenanceFields = Pick<SeedPlatform["facts"], "verificationStatus" | "lastVerifiedAt" | "verifiedBy" | "provenanceNotes">;

function withoutId<T extends { id: string }>(row: T): Omit<T, "id"> {
  const copy: Partial<T> = { ...row };
  delete copy.id;
  return copy as Omit<T, "id">;
}

async function replaceLinks(tx: Tx, table: LinkTable, links: { recordId: string; sourceIds: string[] }[]) {
  if (links.length === 0) return;
  await tx.delete(table).where(inArray(table.recordId, links.map((l) => l.recordId)));
  const rows = links.flatMap((l) => l.sourceIds.map((sourceId) => ({ recordId: l.recordId, sourceId })));
  if (rows.length > 0) await tx.insert(table).values(rows).onConflictDoNothing();
}

export async function loadSeedPlatform(db: Db, p: SeedPlatform): Promise<SeedSummary> {
  return db.transaction(async (tx) => {
    const sourceIds = new Map<string, string>();
    for (const s of p.sources) {
      const [row] = await tx
        .insert(sources)
        .values({ url: s.url, type: s.type, title: s.title })
        .onConflictDoUpdate({ target: sources.url, set: { type: s.type, title: s.title } })
        .returning({ id: sources.id });
      sourceIds.set(s.key, row!.id);
    }
    const ids = (keys: string[]) => keys.map((k) => sourceIds.get(k)!);
    const prov = (r: ProvenanceFields) => ({
      verificationStatus: r.verificationStatus,
      lastVerifiedAt: toDate(r.lastVerifiedAt),
      verifiedBy: r.verifiedBy,
      provenanceNotes: r.provenanceNotes,
    });

    const platformValues = {
      slug: p.slug,
      name: p.name,
      description: p.description,
      officialUrl: p.officialUrl,
      rulesUrl: p.rulesUrl,
      supportUrl: p.supportUrl,
      active: p.active,
      legalEntity: p.facts.legalEntity,
      operationalNotice: p.facts.operationalNotice,
      ...prov(p.facts),
    };
    const [platform] = await tx
      .insert(platforms)
      .values(platformValues)
      .onConflictDoUpdate({ target: platforms.slug, set: { ...platformValues, updatedAt: sql`now()` } })
      .returning({ id: platforms.id });
    const platformId = platform!.id;
    await tx.delete(platformSources).where(eq(platformSources.recordId, platformId));
    await tx
      .insert(platformSources)
      .values(ids(p.facts.sources).map((sourceId) => ({ recordId: platformId, sourceId })))
      .onConflictDoNothing();

    let unmanaged = 0;

    // Reward rules
    {
      const rows = p.rewardRules.map((r) => ({
        id: seedRecordId(p.slug, "reward", r.key),
        platformId,
        rewardType: r.rewardType,
        currencyCode: r.currencyCode,
        currencyName: r.currencyName,
        amountMin: r.amountMin,
        amountMax: r.amountMax,
        availabilityClass: r.availabilityClass,
        frequency: r.frequency,
        resetType: r.resetType,
        resetLocalTime: r.resetLocalTime,
        resetTimezone: r.resetTimezone,
        resetIntervalMinutes: r.resetIntervalMinutes,
        eligibilityNotes: r.eligibilityNotes,
        active: r.active,
        ...prov(r),
      }));
      for (const row of rows) {
        const set = withoutId(row);
        await tx.insert(rewardRules).values(row).onConflictDoUpdate({ target: rewardRules.id, set: { ...set, updatedAt: sql`now()` } });
      }
      await replaceLinks(tx, rewardRuleSources, p.rewardRules.map((r, i) => ({ recordId: rows[i]!.id, sourceIds: ids(r.sources) })));
      unmanaged += await countUnmanaged(tx, rewardRules, platformId, rows.map((r) => r.id));
    }

    // Redemption rules
    {
      const rows = p.redemptionRules.map((r) => ({
        id: seedRecordId(p.slug, "redemption", r.key),
        platformId,
        currencyCode: r.currencyCode,
        minCashRedemption: r.minCashRedemption,
        minGiftCardRedemption: r.minGiftCardRedemption,
        usdValuePerUnit: r.usdValuePerUnit,
        playthroughMultiplier: r.playthroughMultiplier,
        playthroughNotes: r.playthroughNotes,
        additionalConditions: r.additionalConditions,
        expirationRules: r.expirationRules,
        verificationRequirements: r.verificationRequirements,
        minimumAge: r.minimumAge,
        ...prov(r),
      }));
      for (const row of rows) {
        const set = withoutId(row);
        await tx.insert(redemptionRules).values(row).onConflictDoUpdate({ target: redemptionRules.id, set: { ...set, updatedAt: sql`now()` } });
      }
      await replaceLinks(tx, asLink(redemptionRuleSources), p.redemptionRules.map((r, i) => ({ recordId: rows[i]!.id, sourceIds: ids(r.sources) })));
      unmanaged += await countUnmanaged(tx, redemptionRules, platformId, rows.map((r) => r.id));
    }

    // State rules
    {
      const rows = p.stateRules.map((r) => ({
        id: seedRecordId(p.slug, "state", r.key),
        platformId,
        jurisdictionCode: r.jurisdictionCode,
        checkType: r.checkType,
        status: r.status,
        origin: r.origin,
        effectiveFrom: toDate(r.effectiveFrom),
        effectiveUntil: toDate(r.effectiveUntil),
        notes: r.notes,
        ...prov(r),
      }));
      for (const row of rows) {
        const set = withoutId(row);
        await tx.insert(stateRules).values(row).onConflictDoUpdate({ target: stateRules.id, set: { ...set, updatedAt: sql`now()` } });
      }
      await replaceLinks(tx, asLink(stateRuleSources), p.stateRules.map((r, i) => ({ recordId: rows[i]!.id, sourceIds: ids(r.sources) })));
      unmanaged += await countUnmanaged(tx, stateRules, platformId, rows.map((r) => r.id));
    }

    // Referral programs
    {
      const rows = p.referralPrograms.map((r) => ({
        id: seedRecordId(p.slug, "referral", r.key),
        platformId,
        description: r.description,
        referrerReward: r.referrerReward,
        refereeReward: r.refereeReward,
        requirements: r.requirements,
        termsUrl: r.termsUrl,
        active: r.active,
        ...prov(r),
      }));
      for (const row of rows) {
        const set = withoutId(row);
        await tx.insert(referralPrograms).values(row).onConflictDoUpdate({ target: referralPrograms.id, set: { ...set, updatedAt: sql`now()` } });
      }
      await replaceLinks(tx, asLink(referralProgramSources), p.referralPrograms.map((r, i) => ({ recordId: rows[i]!.id, sourceIds: ids(r.sources) })));
      unmanaged += await countUnmanaged(tx, referralPrograms, platformId, rows.map((r) => r.id));
    }

    return {
      slug: p.slug,
      rewardRules: p.rewardRules.length,
      redemptionRules: p.redemptionRules.length,
      stateRules: p.stateRules.length,
      referralPrograms: p.referralPrograms.length,
      sources: p.sources.length,
      unmanaged,
    };
  });
}

async function countUnmanaged(
  tx: Tx,
  table: typeof rewardRules | typeof redemptionRules | typeof stateRules | typeof referralPrograms,
  platformId: string,
  seededIds: string[],
): Promise<number> {
  const where =
    seededIds.length > 0 ? and(eq(table.platformId, platformId), notInArray(table.id, seededIds)) : eq(table.platformId, platformId);
  const [r] = await tx.select({ n: sql<number>`count(*)::int` }).from(table).where(where);
  return r?.n ?? 0;
}

export async function loadSeedDirectory(db: Db, dir: string): Promise<SeedSummary[]> {
  const files = await readSeedDirectory(dir);
  const out: SeedSummary[] = [];
  for (const p of files) out.push(await loadSeedPlatform(db, p));
  return out;
}
