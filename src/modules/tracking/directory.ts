import { and, asc, desc, eq, inArray, max } from "drizzle-orm";
import type { Db } from "@/db/client";
import {
  affiliateInfo,
  balanceEntries,
  platforms,
  platformSources,
  redemptionRules,
  redemptionRuleSources,
  referralPrograms,
  referralProgramSources,
  rewardClaims,
  rewardRules,
  rewardRuleSources,
  sources,
  type Platform,
  type RewardRule,
} from "@/db/schema";
import { computeAvailability } from "@/modules/platforms/domain/availability";
import { evaluateEligibility, type EligibilityResult } from "@/modules/platforms/domain/eligibility";
import { CHECK_TYPES, type StoredVerificationStatus } from "@/modules/platforms/domain/types";
import { effectiveVerificationStatus, isStale } from "@/modules/platforms/domain/verification";
import { loadStateRules, toResetRuleInput } from "@/modules/platforms/repository";
import { latestBalances, isTrackableReward, orderPlatforms } from "./domain/directory";
import { balanceDto } from "./service";
import {
  AVAILABILITY_LABEL,
  describeReset,
  ELIGIBILITY_LABEL,
  formatAmountRange,
  monogram,
  monogramHue,
  safeExternalUrl,
} from "./domain/display";
import type {
  BalanceDto,
  DailyRewardDto,
  EligibilityDto,
  PlatformDetailDto,
  PlatformSummaryDto,
  SourceDto,
  SponsoredLinkDto,
  VerificationDto,
} from "./dto";

export interface DirectoryDeps {
  db: Db;
  now: () => Date;
  staleAfterDays: number;
}

/** Who is looking. All fields are null for a signed-out visitor. */
export interface Viewer {
  userId: string | null;
  jurisdictionCode: string | null;
  timeZone: string | null;
}

type SourceTable =
  | typeof platformSources
  | typeof rewardRuleSources
  | typeof redemptionRuleSources
  | typeof referralProgramSources;

async function loadSources(db: Db, table: SourceTable, ids: string[]): Promise<Map<string, SourceDto[]>> {
  const out = new Map<string, SourceDto[]>();
  if (ids.length === 0) return out;
  // The four link tables share one shape (record_id, source_id); only the column names differ.
  const link = table as typeof platformSources;
  const rows = await db
    .select({ recordId: link.recordId, url: sources.url, type: sources.type, title: sources.title })
    .from(link)
    .innerJoin(sources, eq(link.sourceId, sources.id))
    .where(inArray(link.recordId, ids))
    .orderBy(asc(sources.url));
  for (const r of rows) {
    const list = out.get(r.recordId) ?? [];
    const url = safeExternalUrl(r.url);
    if (url) list.push({ url, type: r.type, title: r.title });
    out.set(r.recordId, list);
  }
  return out;
}

function verification(
  row: { verificationStatus: StoredVerificationStatus; lastVerifiedAt: Date | null },
  deps: DirectoryDeps,
): VerificationDto {
  const now = deps.now();
  return {
    status: effectiveVerificationStatus(row.verificationStatus, row.lastVerifiedAt, now, deps.staleAfterDays),
    lastVerifiedAt: row.lastVerifiedAt?.toISOString() ?? null,
    stale: isStale(row.lastVerifiedAt, now, deps.staleAfterDays),
  };
}

function eligibilityDto(result: EligibilityResult): EligibilityDto {
  return {
    jurisdictionCode: result.jurisdictionCode,
    overall: result.overall,
    label: ELIGIBILITY_LABEL[result.overall],
    message: result.overallReason.message,
    stale: result.stale,
  };
}

async function sponsoredLinks(db: Db, platformIds: string[]): Promise<Map<string, SponsoredLinkDto>> {
  const out = new Map<string, SponsoredLinkDto>();
  if (platformIds.length === 0) return out;
  const rows = await db
    .select()
    .from(affiliateInfo)
    .where(and(inArray(affiliateInfo.platformId, platformIds), eq(affiliateInfo.active, true)))
    .orderBy(desc(affiliateInfo.updatedAt));
  for (const r of rows) {
    const url = safeExternalUrl(r.affiliateUrl);
    if (!url || out.has(r.platformId)) continue;
    out.set(r.platformId, {
      url,
      label: r.disclosureLabel.trim() || "Sponsored",
      partnerName: r.partnerName,
      termsUrl: safeExternalUrl(r.termsUrl),
    });
  }
  return out;
}

/** The user's latest "collected" mark per reward rule. */
async function lastClaims(db: Db, userId: string, ruleIds: string[]): Promise<Map<string, { id: string; claimedAt: Date }>> {
  const out = new Map<string, { id: string; claimedAt: Date }>();
  if (ruleIds.length === 0) return out;
  const latest = db
    .select({ ruleId: rewardClaims.rewardRuleId, at: max(rewardClaims.claimedAt).as("at") })
    .from(rewardClaims)
    .where(and(eq(rewardClaims.userId, userId), inArray(rewardClaims.rewardRuleId, ruleIds)))
    .groupBy(rewardClaims.rewardRuleId)
    .as("latest");
  const rows = await db
    .select({ id: rewardClaims.id, ruleId: rewardClaims.rewardRuleId, claimedAt: rewardClaims.claimedAt })
    .from(rewardClaims)
    .innerJoin(latest, and(eq(rewardClaims.rewardRuleId, latest.ruleId), eq(rewardClaims.claimedAt, latest.at)))
    .where(eq(rewardClaims.userId, userId));
  for (const r of rows) out.set(r.ruleId, { id: r.id, claimedAt: r.claimedAt });
  return out;
}

function dailyReward(
  rule: RewardRule,
  viewer: Viewer,
  claim: { id: string; claimedAt: Date } | undefined,
  deps: DirectoryDeps,
): DailyRewardDto {
  let availability: DailyRewardDto["availability"] = null;
  if (viewer.userId) {
    const result = computeAvailability({
      rule: toResetRuleInput(rule),
      claims: claim ? [{ claimedAt: claim.claimedAt, confirmed: true }] : [],
      // An empty zone is invalid on purpose: the engine then omits the user-zone display.
      userTimeZone: viewer.timeZone ?? "",
      now: deps.now(),
    });
    const next = result.display.nextAvailable;
    availability = {
      state: result.state,
      label: AVAILABILITY_LABEL[result.state],
      message: result.reason.message,
      nextAvailableAt: result.nextAvailableAt?.toISOString() ?? null,
      nextAvailableText: next?.user?.text ?? next?.operator?.text ?? null,
      canScheduleReminder: result.canScheduleReminder,
    };
  }
  return {
    id: rule.id,
    currencyCode: rule.currencyCode,
    currencyName: rule.currencyName,
    amountText: formatAmountRange(rule.amountMin, rule.amountMax, rule.currencyCode),
    verification: verification(rule, deps),
    availability,
    lastCollectedAt: claim?.claimedAt.toISOString() ?? null,
    lastClaimId: claim?.id ?? null,
  };
}

async function eligibilityFor(deps: DirectoryDeps, platformId: string, jurisdictionCode: string) {
  const rules = await loadStateRules(deps.db, platformId, jurisdictionCode);
  return {
    rules,
    result: evaluateEligibility({ jurisdictionCode, stateRules: rules, now: deps.now(), staleAfterDays: deps.staleAfterDays }),
  };
}

function summary(
  p: Platform,
  viewer: Viewer,
  deps: DirectoryDeps,
  extra: {
    eligibility: EligibilityResult | null;
    rules: RewardRule[];
    claims: Map<string, { id: string; claimedAt: Date }>;
    sponsored: SponsoredLinkDto | null;
  },
): PlatformSummaryDto {
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    description: p.description,
    officialUrl: safeExternalUrl(p.officialUrl),
    monogram: monogram(p.name),
    hue: monogramHue(p.slug),
    operationalNotice: p.operationalNotice,
    verification: verification(p, deps),
    eligibility: extra.eligibility ? eligibilityDto(extra.eligibility) : null,
    dailyRewards: extra.rules.filter(isTrackableReward).map((r) => dailyReward(r, viewer, extra.claims.get(r.id), deps)),
    sponsored: extra.sponsored,
  };
}

/** Active platforms for the directory, ordered by eligibility in the viewer's state, then name. */
export async function listPlatforms(deps: DirectoryDeps, viewer: Viewer): Promise<PlatformSummaryDto[]> {
  const { db } = deps;
  const rows = await db.select().from(platforms).where(eq(platforms.active, true));
  const ids = rows.map((p) => p.id);
  const rules = ids.length
    ? await db.select().from(rewardRules).where(and(inArray(rewardRules.platformId, ids), eq(rewardRules.active, true)))
    : [];
  const claims = viewer.userId ? await lastClaims(db, viewer.userId, rules.filter(isTrackableReward).map((r) => r.id)) : new Map();
  const sponsored = await sponsoredLinks(db, ids);

  const items: { name: string; eligibility: EligibilityResult["overall"] | null; dto: PlatformSummaryDto }[] = [];
  for (const p of rows) {
    const eligibility = viewer.jurisdictionCode ? (await eligibilityFor(deps, p.id, viewer.jurisdictionCode)).result : null;
    const dto = summary(p, viewer, deps, {
      eligibility,
      rules: rules.filter((r) => r.platformId === p.id),
      claims,
      sponsored: sponsored.get(p.id) ?? null,
    });
    items.push({ name: p.name, eligibility: eligibility?.overall ?? null, dto });
  }
  return orderPlatforms(items).map((i) => i.dto);
}

/** One active platform with every documented rule and its sources. Null when not found. */
export async function getPlatformDetail(deps: DirectoryDeps, viewer: Viewer, slug: string): Promise<PlatformDetailDto | null> {
  const { db } = deps;
  const p = await db.query.platforms.findFirst({ where: and(eq(platforms.slug, slug), eq(platforms.active, true)) });
  if (!p) return null;

  const [rules, redemptions, referrals] = await Promise.all([
    db.select().from(rewardRules).where(and(eq(rewardRules.platformId, p.id), eq(rewardRules.active, true))).orderBy(asc(rewardRules.rewardType), asc(rewardRules.currencyCode)),
    db.select().from(redemptionRules).where(eq(redemptionRules.platformId, p.id)).orderBy(asc(redemptionRules.currencyCode)),
    db.select().from(referralPrograms).where(and(eq(referralPrograms.platformId, p.id), eq(referralPrograms.active, true))),
  ]);
  const [platformSrc, ruleSrc, redemptionSrc, referralSrc] = await Promise.all([
    loadSources(db, platformSources, [p.id]),
    loadSources(db, rewardRuleSources, rules.map((r) => r.id)),
    loadSources(db, redemptionRuleSources, redemptions.map((r) => r.id)),
    loadSources(db, referralProgramSources, referrals.map((r) => r.id)),
  ]);
  const claims = viewer.userId ? await lastClaims(db, viewer.userId, rules.filter(isTrackableReward).map((r) => r.id)) : new Map();
  const sponsored = (await sponsoredLinks(db, [p.id])).get(p.id) ?? null;

  let eligibility: EligibilityResult | null = null;
  let eligibilityChecks: PlatformDetailDto["eligibilityChecks"] = [];
  if (viewer.jurisdictionCode) {
    const e = await eligibilityFor(deps, p.id, viewer.jurisdictionCode);
    eligibility = e.result;
    const notesById = new Map(e.rules.map((r) => [r.id, r.notes]));
    eligibilityChecks = CHECK_TYPES.map((checkType) => {
      const c = e.result.checks[checkType];
      return {
        checkType,
        status: c.status,
        label: ELIGIBILITY_LABEL[c.status],
        notes: [...new Set(c.ruleIds.map((id) => notesById.get(id)).filter((n): n is string => !!n))],
        verificationStatus: c.verificationStatus,
        stale: c.stale,
        sources: c.sources.flatMap((s) => {
          const url = safeExternalUrl(s.url);
          return url ? [{ url, type: s.type, title: s.title }] : [];
        }),
      };
    });
  }

  let balances: BalanceDto[] = [];
  if (viewer.userId) balances = await listBalances(db, viewer.userId, p.id);

  return {
    ...summary(p, viewer, deps, { eligibility, rules, claims, sponsored }),
    legalEntity: p.legalEntity,
    rulesUrl: safeExternalUrl(p.rulesUrl),
    supportUrl: safeExternalUrl(p.supportUrl),
    sources: platformSrc.get(p.id) ?? [],
    rewards: rules.map((r) => ({
      id: r.id,
      rewardType: r.rewardType,
      frequency: r.frequency,
      currencyCode: r.currencyCode,
      currencyName: r.currencyName,
      amountText: formatAmountRange(r.amountMin, r.amountMax, r.currencyCode),
      resetText: describeReset(r),
      eligibilityNotes: r.eligibilityNotes,
      verification: verification(r, deps),
      sources: ruleSrc.get(r.id) ?? [],
    })),
    redemption: redemptions.map((r) => ({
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
      verification: verification(r, deps),
      sources: redemptionSrc.get(r.id) ?? [],
    })),
    referrals: referrals.map((r) => ({
      description: r.description,
      referrerReward: r.referrerReward,
      refereeReward: r.refereeReward,
      requirements: r.requirements,
      termsUrl: safeExternalUrl(r.termsUrl),
      verification: verification(r, deps),
      sources: referralSrc.get(r.id) ?? [],
    })),
    eligibilityChecks,
    balances,
  };
}

/** The user's current balances for one platform (newest entry per currency). */
export async function listBalances(db: Db, userId: string, platformId: string): Promise<BalanceDto[]> {
  const rows = await db
    .select()
    .from(balanceEntries)
    .where(and(eq(balanceEntries.userId, userId), eq(balanceEntries.platformId, platformId)));
  return latestBalances(rows).map(balanceDto);
}
