import { and, eq, inArray } from "drizzle-orm";
import type { Db } from "@/db/client";
import { sources, stateRules, stateRuleSources, type RewardRule } from "@/db/schema";
import { evaluateEligibility, type EligibilityResult } from "./domain/eligibility";
import type { ResetRuleInput, SourceRef, StateRuleInput } from "./domain/types";

/** Loads a platform's state rules (optionally for one jurisdiction) with their sources. */
export async function loadStateRules(db: Db, platformId: string, jurisdictionCode?: string): Promise<StateRuleInput[]> {
  const where = jurisdictionCode
    ? and(eq(stateRules.platformId, platformId), eq(stateRules.jurisdictionCode, jurisdictionCode))
    : eq(stateRules.platformId, platformId);
  const rows = await db.select().from(stateRules).where(where);
  if (rows.length === 0) return [];
  const links = await db
    .select({ ruleId: stateRuleSources.recordId, source: sources })
    .from(stateRuleSources)
    .innerJoin(sources, eq(stateRuleSources.sourceId, sources.id))
    .where(inArray(stateRuleSources.recordId, rows.map((r) => r.id)));
  const byRule = new Map<string, SourceRef[]>();
  for (const l of links) {
    const list = byRule.get(l.ruleId) ?? [];
    list.push({ id: l.source.id, url: l.source.url, type: l.source.type, title: l.source.title });
    byRule.set(l.ruleId, list);
  }
  return rows.map((r) => ({
    id: r.id,
    jurisdictionCode: r.jurisdictionCode,
    checkType: r.checkType,
    status: r.status,
    origin: r.origin,
    effectiveFrom: r.effectiveFrom,
    effectiveUntil: r.effectiveUntil,
    notes: r.notes,
    verificationStatus: r.verificationStatus,
    lastVerifiedAt: r.lastVerifiedAt,
    verifiedBy: r.verifiedBy,
    sources: byRule.get(r.id) ?? [],
  }));
}

export async function evaluatePlatformEligibility(
  db: Db,
  input: { platformId: string; jurisdictionCode: string; now: Date; staleAfterDays: number },
): Promise<EligibilityResult> {
  const stateRulesForJurisdiction = await loadStateRules(db, input.platformId, input.jurisdictionCode);
  return evaluateEligibility({
    jurisdictionCode: input.jurisdictionCode,
    stateRules: stateRulesForJurisdiction,
    now: input.now,
    staleAfterDays: input.staleAfterDays,
  });
}

/** Maps a stored reward rule to the availability engine's input. */
export function toResetRuleInput(row: Pick<RewardRule, "resetType" | "resetLocalTime" | "resetTimezone" | "resetIntervalMinutes">): ResetRuleInput {
  return {
    resetType: row.resetType,
    resetLocalTime: row.resetLocalTime,
    resetTimeZone: row.resetTimezone,
    resetIntervalMinutes: row.resetIntervalMinutes,
  };
}
