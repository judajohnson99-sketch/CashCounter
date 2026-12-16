import { describe, expect, it } from "vitest";
import { evaluateEligibility } from "@/modules/platforms/domain/eligibility";
import {
  CHECK_TYPES,
  type CheckType,
  type EligibilityStatus,
  type RuleOrigin,
  type RuleStatus,
  type StateRuleInput,
} from "@/modules/platforms/domain/types";

const now = new Date("2026-06-01T12:00:00Z");
const DAY = 86_400_000;
let seq = 0;

function rule(checkType: CheckType, status: RuleStatus, origin: RuleOrigin = "OPERATOR", over: Partial<StateRuleInput> = {}): StateRuleInput {
  seq++;
  return {
    id: `r${seq}`,
    jurisdictionCode: "NJ",
    checkType,
    status,
    origin,
    effectiveFrom: null,
    effectiveUntil: null,
    notes: null,
    verificationStatus: "VERIFIED",
    lastVerifiedAt: new Date(now.getTime() - 10 * DAY),
    verifiedBy: "tester",
    sources: [{ id: `s${seq}`, url: `https://example.test/rules/${seq}`, type: "OFFICIAL_RULES", title: null }],
    ...over,
  };
}

/** One row per check from a compact map; missing checks get no row. */
function rows(map: Partial<Record<CheckType, RuleStatus>>): StateRuleInput[] {
  return Object.entries(map).map(([c, s]) => rule(c as CheckType, s as RuleStatus));
}

const evalNJ = (stateRules: StateRuleInput[], staleAfterDays?: number) =>
  evaluateEligibility({ jurisdictionCode: "NJ", stateRules, now, staleAfterDays });

const A = "AVAILABLE", P = "PARTIALLY_AVAILABLE", R = "RESTRICTED";

describe("per-check status", () => {
  it("no row for a check is UNKNOWN, never AVAILABLE", () => {
    const res = evalNJ([]);
    for (const c of CHECK_TYPES) {
      expect(res.checks[c].status).toBe("UNKNOWN");
      expect(res.checks[c].reasons.map((r) => r.code)).toContain("NO_RULE");
      expect(res.checks[c].sources).toEqual([]);
    }
  });

  it.each<{ name: string; rows: [RuleStatus, RuleOrigin][]; status: EligibilityStatus; origins: RuleOrigin[] }>([
    { name: "single operator row", rows: [[A, "OPERATOR"]], status: A, origins: ["OPERATOR"] },
    { name: "single state-law row", rows: [[R, "STATE_LAW"]], status: R, origins: ["STATE_LAW"] },
    { name: "conflict: restricted beats available", rows: [[A, "OPERATOR"], [R, "OPERATOR"]], status: R, origins: ["OPERATOR"] },
    { name: "conflict: partial beats available", rows: [[A, "OPERATOR"], [P, "OPERATOR"]], status: P, origins: ["OPERATOR"] },
    { name: "conflict: restricted beats partial", rows: [[P, "STATE_LAW"], [R, "OPERATOR"]], status: R, origins: ["OPERATOR"] },
    { name: "state-law restriction not overridden by operator availability", rows: [[R, "STATE_LAW"], [A, "OPERATOR"]], status: R, origins: ["STATE_LAW"] },
    { name: "operator availability listed first still loses to state law", rows: [[A, "OPERATOR"], [R, "STATE_LAW"]], status: R, origins: ["STATE_LAW"] },
    { name: "tie at the winning level reports both origins, state law first", rows: [[R, "OPERATOR"], [R, "STATE_LAW"]], status: R, origins: ["STATE_LAW", "OPERATOR"] },
  ])("$name", ({ rows: spec, status, origins }) => {
    const res = evalNJ(spec.map(([s, o]) => rule("SWEEPSTAKES", s, o)));
    expect(res.checks.SWEEPSTAKES.status).toBe(status);
    expect(res.checks.SWEEPSTAKES.origins).toEqual(origins);
  });

  it("reports the winning rows' sources only, and flags the conflict", () => {
    const law = rule("REDEMPTION", R, "STATE_LAW");
    const op = rule("REDEMPTION", A, "OPERATOR");
    const res = evalNJ([op, law]);
    expect(res.checks.REDEMPTION.sources).toEqual(law.sources);
    expect(res.checks.REDEMPTION.ruleIds).toEqual([law.id]);
    const codes = res.checks.REDEMPTION.reasons.map((r) => r.code);
    expect(codes).toContain("CONFLICT_MOST_RESTRICTIVE");
    expect(codes).toContain("STATE_LAW_OVERRIDES_OPERATOR");
  });

  it("de-duplicates sources shared by tied rows", () => {
    const shared = { id: "s-shared", url: "https://example.test/law", type: "REGULATOR" as const, title: "Law" };
    const res = evalNJ([rule("SWEEPSTAKES", R, "STATE_LAW", { sources: [shared] }), rule("SWEEPSTAKES", R, "OPERATOR", { sources: [shared] })]);
    expect(res.checks.SWEEPSTAKES.sources).toEqual([shared]);
  });

  it("ignores rows for other jurisdictions", () => {
    const res = evalNJ([rule("REGISTRATION", R, "STATE_LAW", { jurisdictionCode: "NY" })]);
    expect(res.checks.REGISTRATION.status).toBe("UNKNOWN");
  });

  it("ignores rows without a source and says so", () => {
    const res = evalNJ([rule("ENTERTAINMENT", A, "OPERATOR", { sources: [] })]);
    expect(res.checks.ENTERTAINMENT.status).toBe("UNKNOWN");
    expect(res.checks.ENTERTAINMENT.reasons.map((r) => r.code)).toContain("IGNORED_UNSOURCED");
  });

  it.each([
    { name: "not yet effective", over: { effectiveFrom: new Date(now.getTime() + DAY) }, status: "UNKNOWN", code: "NOT_YET_EFFECTIVE" },
    { name: "effective from exactly now", over: { effectiveFrom: now }, status: "RESTRICTED", code: "RULE_APPLIES" },
    { name: "expired", over: { effectiveUntil: now }, status: "UNKNOWN", code: "NO_LONGER_EFFECTIVE" },
    { name: "expires later", over: { effectiveUntil: new Date(now.getTime() + 1) }, status: "RESTRICTED", code: "RULE_APPLIES" },
  ])("effective window: $name", ({ over, status, code }) => {
    const res = evalNJ([rule("SWEEPSTAKES", R, "STATE_LAW", over)]);
    expect(res.checks.SWEEPSTAKES.status).toBe(status);
    expect(res.checks.SWEEPSTAKES.reasons.map((r) => r.code)).toContain(code);
  });

  it("a superseded (ended) restriction no longer blocks a newer availability row", () => {
    const old = rule("SWEEPSTAKES", R, "OPERATOR", { effectiveUntil: new Date(now.getTime() - DAY) });
    const current = rule("SWEEPSTAKES", A, "OPERATOR", { effectiveFrom: new Date(now.getTime() - DAY) });
    expect(evalNJ([old, current]).checks.SWEEPSTAKES.status).toBe("AVAILABLE");
  });
});

describe("staleness", () => {
  it("stale data adds a flag but never changes the status", () => {
    const fresh = evalNJ(rows({ REGISTRATION: A, ENTERTAINMENT: A, SWEEPSTAKES: A, PROMO_CURRENCY: A, REDEMPTION: A }));
    const staleRows = rows({ REGISTRATION: A, ENTERTAINMENT: A, SWEEPSTAKES: A, PROMO_CURRENCY: A, REDEMPTION: A }).map((r) => ({
      ...r,
      lastVerifiedAt: new Date(now.getTime() - 200 * DAY),
    }));
    const stale = evalNJ(staleRows);
    expect(fresh.overall).toBe("AVAILABLE");
    expect(stale.overall).toBe("AVAILABLE");
    expect(fresh.stale).toBe(false);
    expect(stale.stale).toBe(true);
    for (const c of CHECK_TYPES) {
      expect(stale.checks[c].status).toBe(fresh.checks[c].status);
      expect(stale.checks[c].stale).toBe(true);
      expect(stale.checks[c].verificationStatus).toBe("OUTDATED");
    }
  });

  it("uses the configurable threshold", () => {
    const r = [rule("REGISTRATION", A, "OPERATOR", { lastVerifiedAt: new Date(now.getTime() - 40 * DAY) })];
    expect(evalNJ(r).checks.REGISTRATION.stale).toBe(false);
    expect(evalNJ(r, 30).checks.REGISTRATION.stale).toBe(true);
  });

  it("only the winning rows decide the check's staleness and verification status", () => {
    const freshLaw = rule("SWEEPSTAKES", R, "STATE_LAW");
    const staleOp = rule("SWEEPSTAKES", A, "OPERATOR", { lastVerifiedAt: new Date(now.getTime() - 400 * DAY) });
    const res = evalNJ([freshLaw, staleOp]);
    expect(res.checks.SWEEPSTAKES.stale).toBe(false);
    expect(res.checks.SWEEPSTAKES.verificationStatus).toBe("VERIFIED");
  });

  it("reports the weakest verification status among tied winning rows", () => {
    const res = evalNJ([
      rule("SWEEPSTAKES", R, "STATE_LAW"),
      rule("SWEEPSTAKES", R, "OPERATOR", { verificationStatus: "THIRD_PARTY_REPORTED" }),
    ]);
    expect(res.checks.SWEEPSTAKES.verificationStatus).toBe("THIRD_PARTY_REPORTED");
  });

  it("an UNKNOWN check has no verification status and is not stale", () => {
    const res = evalNJ([]);
    expect(res.checks.REDEMPTION.verificationStatus).toBeNull();
    expect(res.checks.REDEMPTION.stale).toBe(false);
    expect(res.stale).toBe(false);
  });
});

describe("overall status", () => {
  type M = Partial<Record<CheckType, RuleStatus>>;
  it.each<{ name: string; map: M; overall: EligibilityStatus; code: string }>([
    // Rule 1: REGISTRATION RESTRICTED -> RESTRICTED, whatever else says.
    { name: "registration restricted", map: { REGISTRATION: R, ENTERTAINMENT: A, SWEEPSTAKES: A, PROMO_CURRENCY: A, REDEMPTION: A }, overall: R, code: "REGISTRATION_RESTRICTED" },
    { name: "registration restricted, rest unknown", map: { REGISTRATION: R }, overall: R, code: "REGISTRATION_RESTRICTED" },
    // Rule 2: all five AVAILABLE.
    { name: "all five available", map: { REGISTRATION: A, ENTERTAINMENT: A, SWEEPSTAKES: A, PROMO_CURRENCY: A, REDEMPTION: A }, overall: A, code: "ALL_AVAILABLE" },
    // Rule 3: REGISTRATION UNKNOWN (which includes all five UNKNOWN).
    { name: "all five unknown", map: {}, overall: "UNKNOWN", code: "REGISTRATION_UNKNOWN" },
    { name: "registration unknown, rest available", map: { ENTERTAINMENT: A, SWEEPSTAKES: A, PROMO_CURRENCY: A, REDEMPTION: A }, overall: "UNKNOWN", code: "REGISTRATION_UNKNOWN" },
    { name: "registration unknown, rest restricted", map: { ENTERTAINMENT: R, SWEEPSTAKES: R, PROMO_CURRENCY: R, REDEMPTION: R }, overall: "UNKNOWN", code: "REGISTRATION_UNKNOWN" },
    // Fix A: registration open but every other check RESTRICTED -> RESTRICTED (nothing usable).
    { name: "registration open, everything else restricted", map: { REGISTRATION: A, ENTERTAINMENT: R, SWEEPSTAKES: R, PROMO_CURRENCY: R, REDEMPTION: R }, overall: R, code: "ONLY_REGISTRATION_OPEN" },
    { name: "registration partial, everything else restricted", map: { REGISTRATION: P, ENTERTAINMENT: R, SWEEPSTAKES: R, PROMO_CURRENCY: R, REDEMPTION: R }, overall: R, code: "ONLY_REGISTRATION_OPEN" },
    // Fix B: registration open but nothing else known to be open -> UNKNOWN (not PARTIALLY_AVAILABLE).
    { name: "registration open, rest unknown", map: { REGISTRATION: A }, overall: "UNKNOWN", code: "NOTHING_KNOWN_BEYOND_REGISTRATION" },
    { name: "registration open, rest restricted or unknown", map: { REGISTRATION: A, SWEEPSTAKES: R, REDEMPTION: R }, overall: "UNKNOWN", code: "NOTHING_KNOWN_BEYOND_REGISTRATION" },
    // Rule 4: anything else -> PARTIALLY_AVAILABLE.
    { name: "one check partial", map: { REGISTRATION: A, ENTERTAINMENT: A, SWEEPSTAKES: P, PROMO_CURRENCY: A, REDEMPTION: A }, overall: P, code: "PARTIAL" },
    { name: "registration partial, rest available", map: { REGISTRATION: P, ENTERTAINMENT: A, SWEEPSTAKES: A, PROMO_CURRENCY: A, REDEMPTION: A }, overall: P, code: "PARTIAL" },
    { name: "entertainment only (sweepstakes restricted)", map: { REGISTRATION: A, ENTERTAINMENT: A, SWEEPSTAKES: R, PROMO_CURRENCY: R, REDEMPTION: R }, overall: P, code: "PARTIAL" },
    { name: "four available, redemption unknown", map: { REGISTRATION: A, ENTERTAINMENT: A, SWEEPSTAKES: A, PROMO_CURRENCY: A }, overall: P, code: "PARTIAL" },
    { name: "one other check partially available", map: { REGISTRATION: A, PROMO_CURRENCY: P }, overall: P, code: "PARTIAL" },
  ])("$name -> $overall", ({ map, overall, code }) => {
    const res = evalNJ(rows(map));
    expect(res.overall).toBe(overall);
    expect(res.overallReason.code).toBe(code);
    // The per-check breakdown is always returned.
    expect(Object.keys(res.checks).sort()).toEqual([...CHECK_TYPES].sort());
  });

  it("never reports AVAILABLE unless all five checks are AVAILABLE", () => {
    // Exhaustive over 4^5 combinations of per-check results.
    const values: (RuleStatus | undefined)[] = [A, P, R, undefined];
    let count = 0;
    const rec = (i: number, map: M) => {
      if (i === CHECK_TYPES.length) {
        const res = evalNJ(rows(map));
        const allAvailable = CHECK_TYPES.every((c) => map[c] === A);
        expect(res.overall === "AVAILABLE").toBe(allAvailable);
        if (map.REGISTRATION === R) expect(res.overall).toBe("RESTRICTED");
        if (map.REGISTRATION === undefined) expect(res.overall).toBe("UNKNOWN");
        count++;
        return;
      }
      for (const v of values) {
        const next = { ...map };
        if (v) next[CHECK_TYPES[i]!] = v;
        rec(i + 1, next);
      }
    };
    rec(0, {});
    expect(count).toBe(1024);
  });
});
