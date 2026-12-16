import path from "node:path";
import { describe, expect, it } from "vitest";
import { computeAvailability } from "@/modules/platforms/domain/availability";
import { evaluateEligibility } from "@/modules/platforms/domain/eligibility";
import { CHECK_TYPES, type StateRuleInput } from "@/modules/platforms/domain/types";
import { readSeedDirectory, seedRecordId } from "@/modules/platforms/seed-loader";

/** Engine tests against the real seed files in db/seed/platforms (pure: no database). */
const SEED_DIR = path.resolve(import.meta.dirname, "../../db/seed/platforms");
const now = new Date("2026-12-16T18:00:00Z");

describe("seed data", async () => {
  const seeds = await readSeedDirectory(SEED_DIR);

  it("all seed files validate", () => {
    expect(Array.isArray(seeds)).toBe(true);
  });

  for (const p of seeds) {
    describe(p.slug, () => {
      const sourceById = new Map(p.sources.map((s) => [s.key, s]));
      const rules: StateRuleInput[] = p.stateRules.map((r) => ({
        id: seedRecordId(p.slug, "state", r.key),
        jurisdictionCode: r.jurisdictionCode,
        checkType: r.checkType,
        status: r.status,
        origin: r.origin,
        effectiveFrom: r.effectiveFrom ? new Date(r.effectiveFrom) : null,
        effectiveUntil: r.effectiveUntil ? new Date(r.effectiveUntil) : null,
        notes: r.notes,
        verificationStatus: r.verificationStatus,
        lastVerifiedAt: r.lastVerifiedAt ? new Date(r.lastVerifiedAt) : null,
        verifiedBy: r.verifiedBy,
        sources: r.sources.map((k) => ({ id: k, url: sourceById.get(k)!.url, type: sourceById.get(k)!.type, title: sourceById.get(k)!.title })),
      }));
      const codes = [...new Set(p.stateRules.map((r) => r.jurisdictionCode))];

      it("a jurisdiction with no rows is UNKNOWN on every check", () => {
        const r = evaluateEligibility({ jurisdictionCode: "ZZ", stateRules: rules, now });
        expect(r.overall).toBe("UNKNOWN");
        for (const c of CHECK_TYPES) expect(r.checks[c].status).toBe("UNKNOWN");
      });

      it("overall AVAILABLE only when all five checks are AVAILABLE; RESTRICTED rows never read as available", () => {
        for (const code of codes) {
          const r = evaluateEligibility({ jurisdictionCode: code, stateRules: rules, now });
          if (r.overall === "AVAILABLE") for (const c of CHECK_TYPES) expect(r.checks[c].status).toBe("AVAILABLE");
          for (const row of rules.filter((x) => x.jurisdictionCode === code && x.status === "RESTRICTED")) {
            const inWindow = (!row.effectiveFrom || row.effectiveFrom <= now) && (!row.effectiveUntil || now < row.effectiveUntil);
            if (inWindow) expect(r.checks[row.checkType].status).toBe("RESTRICTED");
          }
        }
      });

      it("availability engine handles every reward rule; UNKNOWN resets never schedule reminders", () => {
        for (const rule of p.rewardRules) {
          const res = computeAvailability({
            rule: {
              resetType: rule.resetType,
              resetLocalTime: rule.resetLocalTime,
              resetTimeZone: rule.resetTimezone,
              resetIntervalMinutes: rule.resetIntervalMinutes,
            },
            claims: [{ claimedAt: new Date(now.getTime() - 60_000), confirmed: true }],
            userTimeZone: "America/Chicago",
            now,
          });
          if (rule.resetType === "UNKNOWN") {
            expect(res.state).toBe("UNKNOWN");
            expect(res.canScheduleReminder).toBe(false);
          } else {
            expect(res.state).not.toBe("UNKNOWN");
            expect(res.nextAvailableAt).not.toBeNull();
          }
        }
      });
    });
  }
});
