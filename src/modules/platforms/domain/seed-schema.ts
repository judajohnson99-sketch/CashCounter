import { z } from "zod";
import { isValidTimeZone } from "./availability";
import {
  AVAILABILITY_CLASSES,
  CHECK_TYPES,
  RESET_TYPES,
  RULE_ORIGINS,
  RULE_STATUSES,
  SOURCE_TYPES,
  STORED_VERIFICATION_STATUSES,
  type SourceType,
} from "./types";

/**
 * Schema for platform seed files (db/seed/platforms/*.json). Pure: no database or framework.
 * Seed files are the only place platform facts live in the repository. The rules here encode
 * the research rules:
 *  - every record cites at least one source declared in the same file;
 *  - VERIFIED / PARTIALLY_VERIFIED need a verification date and an official or regulator source;
 *  - THIRD_PARTY_REPORTED must not be backed only by official sources (it would then be VERIFIED);
 *  - a STATE_LAW restriction must cite a REGULATOR source (regulator, statute or official notice);
 *  - amounts are decimal strings, never JSON numbers (no floats);
 *  - reset fields follow the same consistency rule as the database CHECK.
 * Unknown facts are expressed by leaving fields null or by omitting the record. Never by guessing.
 */

export const REWARD_TYPES = [
  "DAILY_BONUS",
  "SIGNUP_BONUS",
  "MAIL_IN_REQUEST",
  "SOCIAL_MEDIA_PROMO",
  "REFERRAL_BONUS",
  "LOYALTY",
  "OTHER",
] as const;

export const REWARD_FREQUENCIES = ["ONE_TIME", "DAILY", "WEEKLY", "MONTHLY", "INTERVAL", "IRREGULAR", "UNKNOWN"] as const;

const OFFICIAL_SOURCE_TYPES: SourceType[] = ["OFFICIAL_RULES", "OFFICIAL_SUPPORT", "OFFICIAL_SITE", "REGULATOR"];

const key = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "keys are lower-case kebab-case");
const decimal = z.string().regex(/^\d{1,14}(\.\d{1,6})?$/, "amounts are decimal strings, never numbers");
const instant = z.iso.datetime({ offset: true });
const nullableText = z.string().min(1).nullable().default(null);
const httpsUrl = z.url({ protocol: /^https$/ });

const provenance = {
  verificationStatus: z.enum(STORED_VERIFICATION_STATUSES),
  lastVerifiedAt: instant.nullable().default(null),
  verifiedBy: nullableText,
  /** Page and section the fact came from, and any caveat. Paraphrase only. */
  provenanceNotes: nullableText,
  sources: z.array(key).min(1, "every record cites at least one source"),
};

export const seedSourceSchema = z.strictObject({
  key,
  url: httpsUrl,
  type: z.enum(SOURCE_TYPES),
  title: z.string().min(1),
});

export const seedRewardRuleSchema = z.strictObject({
  key,
  rewardType: z.enum(REWARD_TYPES),
  currencyCode: z.string().min(1),
  currencyName: z.string().min(1),
  amountMin: decimal.nullable().default(null),
  amountMax: decimal.nullable().default(null),
  availabilityClass: z.enum(AVAILABILITY_CLASSES),
  frequency: z.enum(REWARD_FREQUENCIES).default("UNKNOWN"),
  resetType: z.enum(RESET_TYPES).default("UNKNOWN"),
  resetLocalTime: z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/)
    .nullable()
    .default(null),
  resetTimezone: z.string().nullable().default(null),
  resetIntervalMinutes: z.number().int().positive().nullable().default(null),
  eligibilityNotes: nullableText,
  active: z.boolean().default(true),
  ...provenance,
});

export const seedRedemptionRuleSchema = z.strictObject({
  key,
  currencyCode: z.string().min(1),
  minCashRedemption: decimal.nullable().default(null),
  minGiftCardRedemption: decimal.nullable().default(null),
  usdValuePerUnit: decimal.nullable().default(null),
  playthroughMultiplier: decimal.nullable().default(null),
  playthroughNotes: nullableText,
  additionalConditions: nullableText,
  expirationRules: nullableText,
  verificationRequirements: nullableText,
  minimumAge: z.number().int().min(1).max(120).nullable().default(null),
  ...provenance,
});

export const seedStateRuleSchema = z.strictObject({
  key,
  jurisdictionCode: z.string().regex(/^[A-Z]{2}$/),
  checkType: z.enum(CHECK_TYPES),
  status: z.enum(RULE_STATUSES),
  origin: z.enum(RULE_ORIGINS),
  effectiveFrom: instant.nullable().default(null),
  effectiveUntil: instant.nullable().default(null),
  notes: nullableText,
  ...provenance,
});

export const seedReferralProgramSchema = z.strictObject({
  key,
  description: nullableText,
  referrerReward: nullableText,
  refereeReward: nullableText,
  requirements: nullableText,
  termsUrl: httpsUrl.nullable().default(null),
  active: z.boolean().default(true),
  ...provenance,
});

export const seedPlatformSchema = z
  .strictObject({
    slug: key,
    name: z.string().min(1),
    description: nullableText,
    officialUrl: httpsUrl,
    rulesUrl: httpsUrl.nullable().default(null),
    supportUrl: httpsUrl.nullable().default(null),
    active: z.boolean().default(true),
    /** Platform-level facts; they share the record's provenance fields. */
    facts: z.strictObject({
      legalEntity: nullableText,
      operationalNotice: nullableText,
      ...provenance,
    }),
    sources: z.array(seedSourceSchema).min(1),
    rewardRules: z.array(seedRewardRuleSchema).default([]),
    redemptionRules: z.array(seedRedemptionRuleSchema).default([]),
    stateRules: z.array(seedStateRuleSchema).default([]),
    referralPrograms: z.array(seedReferralProgramSchema).default([]),
  })
  .superRefine((p, ctx) => {
    const byKey = new Map<string, z.infer<typeof seedSourceSchema>>();
    p.sources.forEach((s, i) => {
      if (byKey.has(s.key)) ctx.addIssue({ code: "custom", path: ["sources", i, "key"], message: `duplicate source key ${s.key}` });
      byKey.set(s.key, s);
    });
    const urls = new Set<string>();
    p.sources.forEach((s, i) => {
      if (urls.has(s.url)) ctx.addIssue({ code: "custom", path: ["sources", i, "url"], message: `duplicate source url ${s.url}` });
      urls.add(s.url);
    });

    type Rec = { verificationStatus: string; lastVerifiedAt: string | null; sources: string[] };
    const checkProvenance = (rec: Rec, path: (string | number)[]) => {
      const types: SourceType[] = [];
      rec.sources.forEach((k, i) => {
        const s = byKey.get(k);
        if (!s) ctx.addIssue({ code: "custom", path: [...path, "sources", i], message: `unknown source key ${k}` });
        else types.push(s.type);
      });
      const verified = rec.verificationStatus === "VERIFIED" || rec.verificationStatus === "PARTIALLY_VERIFIED";
      if (verified && !rec.lastVerifiedAt) {
        ctx.addIssue({ code: "custom", path: [...path, "lastVerifiedAt"], message: "VERIFIED needs lastVerifiedAt" });
      }
      if (verified && !types.some((t) => OFFICIAL_SOURCE_TYPES.includes(t))) {
        ctx.addIssue({ code: "custom", path: [...path, "sources"], message: "VERIFIED needs an official or regulator source" });
      }
      if (rec.verificationStatus === "THIRD_PARTY_REPORTED" && !types.some((t) => t === "THIRD_PARTY" || t === "NEWS")) {
        ctx.addIssue({ code: "custom", path: [...path, "sources"], message: "THIRD_PARTY_REPORTED needs a third-party or news source" });
      }
    };

    checkProvenance(p.facts, ["facts"]);

    const sections = ["rewardRules", "redemptionRules", "stateRules", "referralPrograms"] as const;
    for (const section of sections) {
      const seen = new Set<string>();
      (p[section] as (Rec & { key: string })[]).forEach((rec, i) => {
        if (seen.has(rec.key)) ctx.addIssue({ code: "custom", path: [section, i, "key"], message: `duplicate key ${rec.key}` });
        seen.add(rec.key);
        checkProvenance(rec, [section, i]);
      });
    }

    p.rewardRules.forEach((r, i) => {
      const path = ["rewardRules", i];
      const ok =
        (r.resetType === "FIXED_DAILY" &&
          r.resetLocalTime !== null &&
          r.resetTimezone !== null &&
          r.resetIntervalMinutes === null) ||
        (r.resetType === "ROLLING_FROM_CLAIM" && r.resetIntervalMinutes !== null && r.resetLocalTime === null) ||
        (r.resetType === "UNKNOWN" && r.resetLocalTime === null && r.resetTimezone === null && r.resetIntervalMinutes === null);
      if (!ok) ctx.addIssue({ code: "custom", path, message: `reset fields do not match resetType ${r.resetType}` });
      if (r.resetTimezone !== null && !isValidTimeZone(r.resetTimezone)) {
        ctx.addIssue({ code: "custom", path: [...path, "resetTimezone"], message: `not an IANA zone: ${r.resetTimezone}` });
      }
      if (r.amountMin !== null && r.amountMax !== null && compareDecimal(r.amountMin, r.amountMax) > 0) {
        ctx.addIssue({ code: "custom", path, message: "amountMin > amountMax" });
      }
    });

    p.stateRules.forEach((r, i) => {
      const path = ["stateRules", i];
      if (r.origin === "STATE_LAW" && !r.sources.some((k) => byKey.get(k)?.type === "REGULATOR")) {
        ctx.addIssue({ code: "custom", path: [...path, "sources"], message: "STATE_LAW rows must cite a REGULATOR source" });
      }
      if (r.effectiveFrom && r.effectiveUntil && Date.parse(r.effectiveFrom) >= Date.parse(r.effectiveUntil)) {
        ctx.addIssue({ code: "custom", path, message: "effectiveFrom must be before effectiveUntil" });
      }
    });
  });

/** Compares two non-negative decimal strings exactly (no float conversion). */
export function compareDecimal(a: string, b: string): number {
  const [ai = "", af = ""] = a.split(".");
  const [bi = "", bf = ""] = b.split(".");
  const ia = ai.replace(/^0+(?=\d)/, "");
  const ib = bi.replace(/^0+(?=\d)/, "");
  if (ia.length !== ib.length) return ia.length < ib.length ? -1 : 1;
  const width = Math.max(af.length, bf.length);
  const x = ia + af.padEnd(width, "0");
  const y = ib + bf.padEnd(width, "0");
  return x === y ? 0 : x < y ? -1 : 1;
}

export type SeedPlatform = z.infer<typeof seedPlatformSchema>;

/** Parses one seed file's JSON; throws a readable error naming the file. */
export function parseSeedPlatform(json: unknown, fileLabel: string): SeedPlatform {
  const r = seedPlatformSchema.safeParse(json);
  if (!r.success) {
    const issues = r.error.issues.map((i) => `  ${i.path.join(".")}: ${i.message}`).join("\n");
    throw new Error(`Invalid seed file ${fileLabel}:\n${issues}`);
  }
  return r.data;
}
