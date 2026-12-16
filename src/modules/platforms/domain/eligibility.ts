import { DEFAULT_STALE_AFTER_DAYS, effectiveVerificationStatus, isStale, weakestVerificationStatus } from "./verification";
import {
  CHECK_TYPES,
  type CheckType,
  type EligibilityStatus,
  type RuleOrigin,
  type RuleStatus,
  type SourceRef,
  type StateRuleInput,
  type VerificationStatus,
} from "./types";

/**
 * Eligibility engine (pure). Decides, for one platform and one jurisdiction, the status of each
 * check and an overall status. Rules:
 *  - No applicable row for a check -> UNKNOWN. Never defaults to AVAILABLE.
 *  - Rows without a source, outside their effective window, or for another jurisdiction are ignored.
 *  - Conflicts: the most restrictive row wins (RESTRICTED > PARTIALLY_AVAILABLE > AVAILABLE), so a
 *    STATE_LAW restriction can never be overridden by an OPERATOR availability row.
 *  - Staleness adds flags only; it never changes a status.
 */

export interface Reason {
  code:
    | "NO_RULE"
    | "RULE_APPLIES"
    | "CONFLICT_MOST_RESTRICTIVE"
    | "STATE_LAW_OVERRIDES_OPERATOR"
    | "IGNORED_UNSOURCED"
    | "NOT_YET_EFFECTIVE"
    | "NO_LONGER_EFFECTIVE";
  message: string;
  ruleIds: string[];
}

export interface CheckResult {
  checkType: CheckType;
  status: EligibilityStatus;
  /** Origins of the winning rows; STATE_LAW listed first. Empty when UNKNOWN. */
  origins: RuleOrigin[];
  /** Sources of the winning rows, de-duplicated by id. */
  sources: SourceRef[];
  /** Ids of the winning rows. */
  ruleIds: string[];
  reasons: Reason[];
  /** True when any winning row is stale. */
  stale: boolean;
  /** Weakest read-time verification status among the winning rows; null when UNKNOWN. */
  verificationStatus: VerificationStatus | null;
}

export type OverallReasonCode =
  | "REGISTRATION_RESTRICTED"
  | "ALL_AVAILABLE"
  | "REGISTRATION_UNKNOWN"
  | "ONLY_REGISTRATION_OPEN"
  | "NOTHING_KNOWN_BEYOND_REGISTRATION"
  | "PARTIAL";

export interface EligibilityResult {
  jurisdictionCode: string;
  overall: EligibilityStatus;
  overallReason: { code: OverallReasonCode; message: string };
  checks: Record<CheckType, CheckResult>;
  /** True when any check's winning data is stale. */
  stale: boolean;
}

export interface EligibilityInput {
  jurisdictionCode: string;
  /** State rules for one platform (any jurisdiction; others are filtered out). */
  stateRules: StateRuleInput[];
  now: Date;
  staleAfterDays?: number;
}

const SEVERITY: Record<RuleStatus, number> = { AVAILABLE: 0, PARTIALLY_AVAILABLE: 1, RESTRICTED: 2 };

function evaluateCheck(checkType: CheckType, rows: StateRuleInput[], now: Date, staleAfterDays: number): CheckResult {
  const reasons: Reason[] = [];
  const unsourced = rows.filter((r) => r.sources.length === 0);
  const notYet = rows.filter((r) => r.sources.length > 0 && r.effectiveFrom && r.effectiveFrom.getTime() > now.getTime());
  const ended = rows.filter((r) => r.sources.length > 0 && r.effectiveUntil && r.effectiveUntil.getTime() <= now.getTime());
  const ignored = new Set([...unsourced, ...notYet, ...ended]);
  const applicable = rows.filter((r) => !ignored.has(r));

  if (unsourced.length) {
    reasons.push({ code: "IGNORED_UNSOURCED", message: "Ignored rules that have no source.", ruleIds: unsourced.map((r) => r.id) });
  }
  if (notYet.length) {
    reasons.push({ code: "NOT_YET_EFFECTIVE", message: "Some rules are not in effect yet.", ruleIds: notYet.map((r) => r.id) });
  }
  if (ended.length) {
    reasons.push({ code: "NO_LONGER_EFFECTIVE", message: "Some rules are no longer in effect.", ruleIds: ended.map((r) => r.id) });
  }

  if (applicable.length === 0) {
    reasons.unshift({ code: "NO_RULE", message: "No sourced rule on record for this check.", ruleIds: [] });
    return { checkType, status: "UNKNOWN", origins: [], sources: [], ruleIds: [], reasons, stale: false, verificationStatus: null };
  }

  const maxSeverity = Math.max(...applicable.map((r) => SEVERITY[r.status]));
  const winners = applicable.filter((r) => SEVERITY[r.status] === maxSeverity);
  const losers = applicable.filter((r) => SEVERITY[r.status] < maxSeverity);
  const status = winners[0]!.status;

  reasons.unshift({ code: "RULE_APPLIES", message: `Rule says ${status}.`, ruleIds: winners.map((r) => r.id) });
  if (losers.length) {
    reasons.push({
      code: "CONFLICT_MOST_RESTRICTIVE",
      message: "Rules conflict; the most restrictive one applies.",
      ruleIds: losers.map((r) => r.id),
    });
    if (winners.some((r) => r.origin === "STATE_LAW") && losers.some((r) => r.origin === "OPERATOR")) {
      reasons.push({
        code: "STATE_LAW_OVERRIDES_OPERATOR",
        message: "State law is more restrictive than the operator's listing.",
        ruleIds: losers.filter((r) => r.origin === "OPERATOR").map((r) => r.id),
      });
    }
  }

  const origins: RuleOrigin[] = (["STATE_LAW", "OPERATOR"] as const).filter((o) => winners.some((r) => r.origin === o));
  const sources = new Map<string, SourceRef>();
  for (const r of winners) for (const s of r.sources) if (!sources.has(s.id)) sources.set(s.id, s);

  return {
    checkType,
    status,
    origins,
    sources: [...sources.values()],
    ruleIds: winners.map((r) => r.id),
    reasons,
    stale: winners.some((r) => isStale(r.lastVerifiedAt, now, staleAfterDays)),
    verificationStatus: weakestVerificationStatus(
      winners.map((r) => effectiveVerificationStatus(r.verificationStatus, r.lastVerifiedAt, now, staleAfterDays)),
    ),
  };
}

/**
 * Overall precedence (the specified rules, plus two fixes marked FIX):
 *  1. REGISTRATION RESTRICTED -> RESTRICTED.
 *  2. All five AVAILABLE -> AVAILABLE.
 *  3. REGISTRATION UNKNOWN (this includes "all five UNKNOWN") -> UNKNOWN.
 *  4. FIX A: registration is open but all four other checks are RESTRICTED -> RESTRICTED.
 *     As specified this was PARTIALLY_AVAILABLE, which overstates a platform where nothing but
 *     account creation is allowed.
 *  5. FIX B: registration is open but no other check is AVAILABLE or PARTIALLY_AVAILABLE
 *     (each is RESTRICTED or UNKNOWN) -> UNKNOWN. As specified this was PARTIALLY_AVAILABLE,
 *     which turns "we only know you can sign up" into a positive availability claim.
 *  6. Anything else -> PARTIALLY_AVAILABLE.
 */
export function overallStatus(statuses: Record<CheckType, EligibilityStatus>): EligibilityResult["overallReason"] & {
  status: EligibilityStatus;
} {
  const reg = statuses.REGISTRATION;
  const others = CHECK_TYPES.filter((c) => c !== "REGISTRATION").map((c) => statuses[c]);
  if (reg === "RESTRICTED") {
    return { status: "RESTRICTED", code: "REGISTRATION_RESTRICTED", message: "Registration is restricted in this jurisdiction." };
  }
  if (reg === "AVAILABLE" && others.every((s) => s === "AVAILABLE")) {
    return { status: "AVAILABLE", code: "ALL_AVAILABLE", message: "All checks are available." };
  }
  if (reg === "UNKNOWN") {
    return { status: "UNKNOWN", code: "REGISTRATION_UNKNOWN", message: "Registration availability is not confirmed." };
  }
  if (others.every((s) => s === "RESTRICTED")) {
    return {
      status: "RESTRICTED",
      code: "ONLY_REGISTRATION_OPEN",
      message: "Only registration is open; every other check is restricted.",
    };
  }
  if (others.every((s) => s === "RESTRICTED" || s === "UNKNOWN")) {
    return {
      status: "UNKNOWN",
      code: "NOTHING_KNOWN_BEYOND_REGISTRATION",
      message: "Nothing beyond registration is confirmed available.",
    };
  }
  return { status: "PARTIALLY_AVAILABLE", code: "PARTIAL", message: "Some checks are available; see the breakdown." };
}

export function evaluateEligibility(input: EligibilityInput): EligibilityResult {
  const staleAfterDays = input.staleAfterDays ?? DEFAULT_STALE_AFTER_DAYS;
  const inJurisdiction = input.stateRules.filter((r) => r.jurisdictionCode === input.jurisdictionCode);
  const checks = Object.fromEntries(
    CHECK_TYPES.map((c) => [c, evaluateCheck(c, inJurisdiction.filter((r) => r.checkType === c), input.now, staleAfterDays)]),
  ) as Record<CheckType, CheckResult>;
  const statuses = Object.fromEntries(CHECK_TYPES.map((c) => [c, checks[c].status])) as Record<CheckType, EligibilityStatus>;
  const { status, code, message } = overallStatus(statuses);
  return {
    jurisdictionCode: input.jurisdictionCode,
    overall: status,
    overallReason: { code, message },
    checks,
    stale: CHECK_TYPES.some((c) => checks[c].stale),
  };
}
