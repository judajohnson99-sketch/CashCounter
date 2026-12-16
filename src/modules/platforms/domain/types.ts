/**
 * Pure domain types for platform data. Mirrors the database enums in src/db/schema.ts
 * (a unit test asserts they stay in sync). No framework or database imports.
 */

export const CHECK_TYPES = ["REGISTRATION", "ENTERTAINMENT", "SWEEPSTAKES", "PROMO_CURRENCY", "REDEMPTION"] as const;
export type CheckType = (typeof CHECK_TYPES)[number];

/** Status a stored state_rule row can assert. "No row" is how UNKNOWN is expressed. */
export const RULE_STATUSES = ["AVAILABLE", "PARTIALLY_AVAILABLE", "RESTRICTED"] as const;
export type RuleStatus = (typeof RULE_STATUSES)[number];

/** Status the eligibility engine reports. */
export type EligibilityStatus = RuleStatus | "UNKNOWN";

export const RULE_ORIGINS = ["OPERATOR", "STATE_LAW"] as const;
export type RuleOrigin = (typeof RULE_ORIGINS)[number];

/** Stored verification statuses. OUTDATED is never stored: it is derived at read time. */
export const STORED_VERIFICATION_STATUSES = [
  "VERIFIED",
  "PARTIALLY_VERIFIED",
  "THIRD_PARTY_REPORTED",
  "ACCOUNT_DEPENDENT",
  "UNVERIFIED",
] as const;
export type StoredVerificationStatus = (typeof STORED_VERIFICATION_STATUSES)[number];
export type VerificationStatus = StoredVerificationStatus | "OUTDATED";

export const SOURCE_TYPES = [
  "OFFICIAL_RULES",
  "OFFICIAL_SUPPORT",
  "OFFICIAL_SITE",
  "REGULATOR",
  "NEWS",
  "THIRD_PARTY",
] as const;
export type SourceType = (typeof SOURCE_TYPES)[number];

export const AVAILABILITY_CLASSES = ["GUARANTEED", "CONDITIONAL", "ACCOUNT_DEPENDENT"] as const;
export type AvailabilityClass = (typeof AVAILABILITY_CLASSES)[number];

export const RESET_TYPES = ["FIXED_DAILY", "ROLLING_FROM_CLAIM", "UNKNOWN"] as const;
export type ResetType = (typeof RESET_TYPES)[number];

export interface SourceRef {
  id: string;
  url: string;
  type: SourceType;
  title: string | null;
}

/** Record-level provenance carried by reward, redemption, state and referral rows. */
export interface Provenance {
  verificationStatus: StoredVerificationStatus;
  lastVerifiedAt: Date | null;
  verifiedBy: string | null;
  sources: SourceRef[];
}

export interface StateRuleInput extends Provenance {
  id: string;
  jurisdictionCode: string;
  checkType: CheckType;
  status: RuleStatus;
  origin: RuleOrigin;
  /** Instant the rule takes effect; null means "in effect as far as the source says". */
  effectiveFrom: Date | null;
  /** Instant the rule stops applying (superseded or repealed); null means open-ended. */
  effectiveUntil: Date | null;
  notes: string | null;
}

export interface ResetRuleInput {
  resetType: ResetType;
  /** "HH:MM" or "HH:MM:SS" wall-clock time in resetTimeZone. Required for FIXED_DAILY. */
  resetLocalTime: string | null;
  /** IANA zone of the operator's reset. Required for FIXED_DAILY. Never assumed. */
  resetTimeZone: string | null;
  /** Documented interval for ROLLING_FROM_CLAIM, in minutes of elapsed time. */
  resetIntervalMinutes: number | null;
}

export interface ClaimRecord {
  claimedAt: Date;
  /** Only confirmed claims count toward availability. */
  confirmed: boolean;
}
