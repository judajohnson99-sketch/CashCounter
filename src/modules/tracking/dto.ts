/**
 * Response shapes for the platform directory and the user's own records (API v1).
 * Instants are ISO-8601 UTC strings. Amounts are decimal strings. Unknown values are null and are
 * displayed as "Not confirmed"; they are never filled with a default.
 */
import type { AvailabilityState } from "@/modules/platforms/domain/availability";
import type { CheckType, EligibilityStatus, SourceType, VerificationStatus } from "@/modules/platforms/domain/types";

export interface ProfileDto {
  homeState: string | null;
  timeZone: string | null;
}

export interface SourceDto {
  url: string;
  type: SourceType;
  title: string | null;
}

export interface VerificationDto {
  /** Read-time status: OUTDATED when a past verification has aged out. */
  status: VerificationStatus;
  lastVerifiedAt: string | null;
  stale: boolean;
}

export interface EligibilityDto {
  jurisdictionCode: string;
  overall: EligibilityStatus;
  label: string;
  message: string;
  stale: boolean;
}

export interface AvailabilityDto {
  state: AvailabilityState;
  label: string;
  message: string;
  nextAvailableAt: string | null;
  /** In the user's zone when set, otherwise the operator's documented zone. */
  nextAvailableText: string | null;
  canScheduleReminder: boolean;
}

export interface DailyRewardDto {
  id: string;
  currencyCode: string;
  currencyName: string;
  amountText: string;
  verification: VerificationDto;
  /** Present only for signed-in users. */
  availability: AvailabilityDto | null;
  /** The user's own most recent "collected" mark. */
  lastCollectedAt: string | null;
  lastClaimId: string | null;
}

/** Our affiliate link. Always labelled, shown apart from the official-site link. */
export interface SponsoredLinkDto {
  url: string;
  label: string;
  partnerName: string | null;
  termsUrl: string | null;
}

export interface PlatformSummaryDto {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  officialUrl: string | null;
  monogram: string;
  hue: number;
  operationalNotice: string | null;
  verification: VerificationDto;
  eligibility: EligibilityDto | null;
  dailyRewards: DailyRewardDto[];
  sponsored: SponsoredLinkDto | null;
}

export interface RewardDto {
  id: string;
  rewardType: string;
  frequency: string;
  currencyCode: string;
  currencyName: string;
  amountText: string;
  resetText: string;
  eligibilityNotes: string | null;
  verification: VerificationDto;
  sources: SourceDto[];
}

export interface RedemptionDto {
  currencyCode: string;
  minCashRedemption: string | null;
  minGiftCardRedemption: string | null;
  usdValuePerUnit: string | null;
  playthroughMultiplier: string | null;
  playthroughNotes: string | null;
  additionalConditions: string | null;
  expirationRules: string | null;
  verificationRequirements: string | null;
  minimumAge: number | null;
  verification: VerificationDto;
  sources: SourceDto[];
}

export interface ReferralDto {
  description: string | null;
  referrerReward: string | null;
  refereeReward: string | null;
  requirements: string | null;
  termsUrl: string | null;
  verification: VerificationDto;
  sources: SourceDto[];
}

export interface EligibilityCheckDto {
  checkType: CheckType;
  status: EligibilityStatus;
  label: string;
  notes: string[];
  verificationStatus: VerificationStatus | null;
  stale: boolean;
  sources: SourceDto[];
}

export interface BalanceDto {
  id: string;
  platformId: string;
  currencyCode: string;
  amount: string;
  recordedAt: string;
  /** Always "recorded by you": the app cannot verify balances with an operator. */
  label: "Recorded by you";
}

export interface ClaimDto {
  id: string;
  rewardRuleId: string;
  claimedAt: string;
}

export interface PlatformDetailDto extends PlatformSummaryDto {
  legalEntity: string | null;
  rulesUrl: string | null;
  supportUrl: string | null;
  sources: SourceDto[];
  rewards: RewardDto[];
  redemption: RedemptionDto[];
  referrals: ReferralDto[];
  eligibilityChecks: EligibilityCheckDto[];
  /** Signed-in users only. */
  balances: BalanceDto[];
}
