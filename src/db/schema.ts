import { sql } from "drizzle-orm";
import {
  type AnyPgColumn,
  bigint,
  boolean,
  check,
  index,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  primaryKey,
  smallint,
  text,
  time,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import {
  AVAILABILITY_CLASSES,
  CHECK_TYPES,
  RESET_TYPES,
  RULE_ORIGINS,
  RULE_STATUSES,
  SOURCE_TYPES,
  STORED_VERIFICATION_STATUSES,
} from "../modules/platforms/domain/types";

/**
 * Phase 1 schema: only what authentication needs.
 * All instants are stored as timestamptz (UTC).
 */

export const userRole = pgEnum("user_role", ["user", "admin"]);

export const users = pgTable(
  "users",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** Normalized (trimmed, lower-cased) email. */
    email: text("email").notNull(),
    passwordHash: text("password_hash").notNull(),
    role: userRole("role").notNull().default("user"),
    /** When the user confirmed they are at least 18. Required at signup. */
    ageConfirmedAt: timestamp("age_confirmed_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("users_email_unique").on(t.email)],
);

export const sessions = pgTable(
  "sessions",
  {
    /** SHA-256 (hex) of the session token. The raw token only lives in the cookie. */
    id: text("id").primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("sessions_user_id_idx").on(t.userId), index("sessions_expires_at_idx").on(t.expiresAt)],
);

export const passwordResetTokens = pgTable(
  "password_reset_tokens",
  {
    /** SHA-256 (hex) of the reset token. */
    id: text("id").primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("password_reset_tokens_user_id_idx").on(t.userId)],
);

/** Fixed-window counters for rate limiting. Postgres-backed so it works on serverless. */
export const rateLimits = pgTable(
  "rate_limits",
  {
    key: text("key").primaryKey(),
    windowStart: timestamp("window_start", { withTimezone: true }).notNull(),
    count: integer("count").notNull().default(0),
  },
  (t) => [index("rate_limits_window_start_idx").on(t.windowStart)],
);

export type User = typeof users.$inferSelect;
export type Role = (typeof userRole.enumValues)[number];


/* ------------------------------------------------------------------------------------------------
 * Phase 2A: platform data. Adding a platform needs only new rows.
 * Enum values come from the pure domain module so the engines and the database cannot drift.
 * Amounts are numeric (returned as strings by the driver), never floats.
 * ---------------------------------------------------------------------------------------------- */


export const jurisdictionKind = pgEnum("jurisdiction_kind", ["STATE", "DISTRICT"]);
export const checkType = pgEnum("check_type", CHECK_TYPES);
export const ruleStatus = pgEnum("rule_status", RULE_STATUSES);
export const ruleOrigin = pgEnum("rule_origin", RULE_ORIGINS);
/** Stored statuses only. OUTDATED is derived at read time and cannot be stored. */
export const verificationStatus = pgEnum("verification_status", STORED_VERIFICATION_STATUSES);
export const sourceType = pgEnum("source_type", SOURCE_TYPES);
export const availabilityClass = pgEnum("availability_class", AVAILABILITY_CLASSES);
export const resetType = pgEnum("reset_type", RESET_TYPES);
export const rewardType = pgEnum("reward_type", [
  "DAILY_BONUS",
  "SIGNUP_BONUS",
  "MAIL_IN_REQUEST",
  "SOCIAL_MEDIA_PROMO",
  "REFERRAL_BONUS",
  "LOYALTY",
  "OTHER",
]);
export const rewardFrequency = pgEnum("reward_frequency", [
  "ONE_TIME",
  "DAILY",
  "WEEKLY",
  "MONTHLY",
  "INTERVAL",
  "IRREGULAR",
  "UNKNOWN",
]);

/** 50 states plus DC; rows are inserted by migration 0002. */
export const jurisdictions = pgTable("jurisdictions", {
  code: varchar("code", { length: 2 }).primaryKey(),
  name: text("name").notNull().unique(),
  kind: jurisdictionKind("kind").notNull(),
});

/** Record-level provenance columns shared by reward, redemption, state and referral rows. */
const provenanceColumns = () => ({
  verificationStatus: verificationStatus("verification_status").notNull().default("UNVERIFIED"),
  lastVerifiedAt: timestamp("last_verified_at", { withTimezone: true }),
  verifiedBy: text("verified_by"),
  provenanceNotes: text("provenance_notes"),
});

const verifiedNeedsDate = (name: string, t: { verificationStatus: AnyPgColumn; lastVerifiedAt: AnyPgColumn }) =>
  check(
    name,
    sql`${t.verificationStatus} NOT IN ('VERIFIED', 'PARTIALLY_VERIFIED') OR ${t.lastVerifiedAt} IS NOT NULL`,
  );

export const platforms = pgTable(
  "platforms",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull().unique(),
    name: text("name").notNull(),
    description: text("description"),
    officialUrl: text("official_url").notNull(),
    rulesUrl: text("rules_url"),
    supportUrl: text("support_url"),
    /** Optional until logo permission is reviewed; the UI uses a generated monogram tile. */
    logoUrl: text("logo_url"),
    active: boolean("active").notNull().default(true),
    /** Legal operator entity as named in the operator's own terms. Null means not confirmed. */
    legalEntity: text("legal_entity"),
    /** Sourced notice that the operator is shutting down, rebranding or exiting states. */
    operationalNotice: text("operational_notice"),
    /** Provenance of the platform-level facts above (entity, notice). */
    ...provenanceColumns(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check("platforms_slug_format", sql`${t.slug} ~ '^[a-z0-9]+(-[a-z0-9]+)*$'`),
    verifiedNeedsDate("platforms_verified_has_date", t),
  ],
);

export const sources = pgTable("sources", {
  id: uuid("id").primaryKey().defaultRandom(),
  url: text("url").notNull().unique(),
  type: sourceType("type").notNull(),
  title: text("title"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

const timestamps = () => ({
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const rewardRules = pgTable(
  "reward_rules",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    platformId: uuid("platform_id")
      .notNull()
      .references(() => platforms.id, { onDelete: "cascade" }),
    rewardType: rewardType("reward_type").notNull(),
    currencyCode: text("currency_code").notNull(),
    currencyName: text("currency_name").notNull(),
    amountMin: numeric("amount_min", { precision: 18, scale: 4 }),
    amountMax: numeric("amount_max", { precision: 18, scale: 4 }),
    availabilityClass: availabilityClass("availability_class").notNull(),
    frequency: rewardFrequency("frequency").notNull().default("UNKNOWN"),
    resetType: resetType("reset_type").notNull().default("UNKNOWN"),
    /** Operator wall-clock reset time; required for FIXED_DAILY. Midnight is never assumed. */
    resetLocalTime: time("reset_local_time"),
    /** Operator IANA zone; required for FIXED_DAILY. */
    resetTimezone: text("reset_timezone"),
    /** Documented elapsed interval; required for ROLLING_FROM_CLAIM. */
    resetIntervalMinutes: integer("reset_interval_minutes"),
    eligibilityNotes: text("eligibility_notes"),
    active: boolean("active").notNull().default(true),
    ...provenanceColumns(),
    ...timestamps(),
  },
  (t) => [
    index("reward_rules_platform_idx").on(t.platformId),
    check("reward_rules_amounts_nonnegative", sql`(${t.amountMin} IS NULL OR ${t.amountMin} >= 0) AND (${t.amountMax} IS NULL OR ${t.amountMax} >= 0)`),
    check("reward_rules_amount_range", sql`${t.amountMin} IS NULL OR ${t.amountMax} IS NULL OR ${t.amountMin} <= ${t.amountMax}`),
    check(
      "reward_rules_reset_fields",
      sql`(${t.resetType} = 'FIXED_DAILY' AND ${t.resetLocalTime} IS NOT NULL AND ${t.resetTimezone} IS NOT NULL AND ${t.resetIntervalMinutes} IS NULL)
       OR (${t.resetType} = 'ROLLING_FROM_CLAIM' AND ${t.resetIntervalMinutes} IS NOT NULL AND ${t.resetIntervalMinutes} > 0 AND ${t.resetLocalTime} IS NULL)
       OR (${t.resetType} = 'UNKNOWN' AND ${t.resetLocalTime} IS NULL AND ${t.resetTimezone} IS NULL AND ${t.resetIntervalMinutes} IS NULL)`,
    ),
    verifiedNeedsDate("reward_rules_verified_has_date", t),
  ],
);

export const redemptionRules = pgTable(
  "redemption_rules",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    platformId: uuid("platform_id")
      .notNull()
      .references(() => platforms.id, { onDelete: "cascade" }),
    currencyCode: text("currency_code").notNull(),
    minCashRedemption: numeric("min_cash_redemption", { precision: 18, scale: 4 }),
    minGiftCardRedemption: numeric("min_gift_card_redemption", { precision: 18, scale: 4 }),
    /** USD per one unit of promotional currency, when documented. Null means not confirmed. */
    usdValuePerUnit: numeric("usd_value_per_unit", { precision: 18, scale: 6 }),
    playthroughMultiplier: numeric("playthrough_multiplier", { precision: 8, scale: 2 }),
    playthroughNotes: text("playthrough_notes"),
    additionalConditions: text("additional_conditions"),
    expirationRules: text("expiration_rules"),
    verificationRequirements: text("verification_requirements"),
    /** Minimum age as documented by the operator; null when not documented. */
    minimumAge: smallint("minimum_age"),
    ...provenanceColumns(),
    ...timestamps(),
  },
  (t) => [
    index("redemption_rules_platform_idx").on(t.platformId),
    check(
      "redemption_rules_nonnegative",
      sql`(${t.minCashRedemption} IS NULL OR ${t.minCashRedemption} >= 0)
      AND (${t.minGiftCardRedemption} IS NULL OR ${t.minGiftCardRedemption} >= 0)
      AND (${t.usdValuePerUnit} IS NULL OR ${t.usdValuePerUnit} >= 0)
      AND (${t.playthroughMultiplier} IS NULL OR ${t.playthroughMultiplier} >= 0)`,
    ),
    check("redemption_rules_minimum_age", sql`${t.minimumAge} IS NULL OR ${t.minimumAge} BETWEEN 1 AND 120`),
    verifiedNeedsDate("redemption_rules_verified_has_date", t),
  ],
);

export const stateRules = pgTable(
  "state_rules",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    platformId: uuid("platform_id")
      .notNull()
      .references(() => platforms.id, { onDelete: "cascade" }),
    jurisdictionCode: varchar("jurisdiction_code", { length: 2 })
      .notNull()
      .references(() => jurisdictions.code),
    checkType: checkType("check_type").notNull(),
    status: ruleStatus("status").notNull(),
    origin: ruleOrigin("origin").notNull(),
    /** Instant the rule takes effect (resolved from the source's local date at data entry). */
    effectiveFrom: timestamp("effective_from", { withTimezone: true }),
    /** Instant the rule stops applying, so superseded rows can be retired without deleting them. */
    effectiveUntil: timestamp("effective_until", { withTimezone: true }),
    notes: text("notes"),
    ...provenanceColumns(),
    ...timestamps(),
  },
  (t) => [
    index("state_rules_platform_jurisdiction_idx").on(t.platformId, t.jurisdictionCode),
    check(
      "state_rules_effective_range",
      sql`${t.effectiveFrom} IS NULL OR ${t.effectiveUntil} IS NULL OR ${t.effectiveFrom} < ${t.effectiveUntil}`,
    ),
    verifiedNeedsDate("state_rules_verified_has_date", t),
  ],
);

export const referralPrograms = pgTable(
  "referral_programs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    platformId: uuid("platform_id")
      .notNull()
      .references(() => platforms.id, { onDelete: "cascade" }),
    description: text("description"),
    referrerReward: text("referrer_reward"),
    refereeReward: text("referee_reward"),
    requirements: text("requirements"),
    termsUrl: text("terms_url"),
    active: boolean("active").notNull().default(true),
    ...provenanceColumns(),
    ...timestamps(),
  },
  (t) => [index("referral_programs_platform_idx").on(t.platformId), verifiedNeedsDate("referral_programs_verified_has_date", t)],
);

/** Our own affiliate relationship. Always displayed as sponsored, apart from the official-site link. */
export const affiliateInfo = pgTable(
  "affiliate_info",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    platformId: uuid("platform_id")
      .notNull()
      .references(() => platforms.id, { onDelete: "cascade" }),
    partnerName: text("partner_name"),
    affiliateUrl: text("affiliate_url").notNull(),
    termsUrl: text("terms_url"),
    disclosureLabel: text("disclosure_label").notNull().default("Sponsored"),
    active: boolean("active").notNull().default(true),
    notes: text("notes"),
    ...timestamps(),
  },
  (t) => [index("affiliate_info_platform_idx").on(t.platformId)],
);

/** Join tables: every provenance-carrying record links to one or more sources. */
function sourceLink<T extends string>(table: string, column: T, parent: () => AnyPgColumn) {
  return pgTable(
    table,
    {
      recordId: uuid(column)
        .notNull()
        .references(parent, { onDelete: "cascade" }),
      sourceId: uuid("source_id")
        .notNull()
        .references(() => sources.id, { onDelete: "restrict" }),
    },
    (t) => [primaryKey({ columns: [t.recordId, t.sourceId] }), index(`${table}_source_idx`).on(t.sourceId)],
  );
}

export const platformSources = sourceLink("platform_sources", "platform_id", () => platforms.id);
export const rewardRuleSources = sourceLink("reward_rule_sources", "reward_rule_id", () => rewardRules.id);
export const redemptionRuleSources = sourceLink("redemption_rule_sources", "redemption_rule_id", () => redemptionRules.id);
export const stateRuleSources = sourceLink("state_rule_sources", "state_rule_id", () => stateRules.id);
export const referralProgramSources = sourceLink("referral_program_sources", "referral_program_id", () => referralPrograms.id);

/** Field-level change history. The editing workflow arrives in Phase 5. */
export const auditLog = pgTable(
  "audit_log",
  {
    id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
    entityType: text("entity_type").notNull(),
    entityId: text("entity_id").notNull(),
    field: text("field").notNull(),
    previousValue: jsonb("previous_value"),
    newValue: jsonb("new_value"),
    editorUserId: uuid("editor_user_id").references(() => users.id, { onDelete: "set null" }),
    /** Kept even if the editor's account is deleted. */
    editorLabel: text("editor_label").notNull(),
    sourceId: uuid("source_id").references(() => sources.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("audit_log_entity_idx").on(t.entityType, t.entityId), index("audit_log_created_at_idx").on(t.createdAt)],
);

export type Platform = typeof platforms.$inferSelect;
export type RewardRule = typeof rewardRules.$inferSelect;
export type StateRule = typeof stateRules.$inferSelect;

/* ------------------------------------------------------------------------------------------------
 * Phase 3: per-user tracking. Everything here is the user's own record, never operator data.
 * ---------------------------------------------------------------------------------------------- */

/** Personalization: home state for eligibility and IANA zone for display. Both optional. */
export const userProfiles = pgTable("user_profiles", {
  userId: uuid("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  homeState: varchar("home_state", { length: 2 }).references(() => jurisdictions.code),
  timeZone: text("time_zone"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/** "I collected this reward" marks made by the user. The app never claims anything itself. */
export const rewardClaims = pgTable(
  "reward_claims",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    rewardRuleId: uuid("reward_rule_id")
      .notNull()
      .references(() => rewardRules.id, { onDelete: "cascade" }),
    /** Server time when the user recorded it (UTC instant). */
    claimedAt: timestamp("claimed_at", { withTimezone: true }).notNull(),
  },
  (t) => [index("reward_claims_user_rule_idx").on(t.userId, t.rewardRuleId, t.claimedAt)],
);

/** Balances "recorded by you". History is kept; the newest row per currency is the current one. */
export const balanceEntries = pgTable(
  "balance_entries",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    platformId: uuid("platform_id")
      .notNull()
      .references(() => platforms.id, { onDelete: "cascade" }),
    currencyCode: text("currency_code").notNull(),
    amount: numeric("amount", { precision: 18, scale: 4 }).notNull(),
    recordedAt: timestamp("recorded_at", { withTimezone: true }).notNull(),
  },
  (t) => [
    index("balance_entries_user_platform_idx").on(t.userId, t.platformId, t.recordedAt),
    check("balance_entries_amount_nonnegative", sql`${t.amount} >= 0`),
    check("balance_entries_currency_format", sql`${t.currencyCode} ~ '^[A-Z]{2,5}$'`),
  ],
);

export type UserProfile = typeof userProfiles.$inferSelect;
