/**
 * Typed contracts for /api/v1. Shared by the web client and, later, the browser extension.
 * Request bodies are the zod schemas below; responses are the interfaces.
 * Mutating requests need header `x-csrf-token` (from GET /api/v1/auth/csrf) and cookies.
 */
export {
  registerInput,
  loginInput,
  passwordResetRequestInput,
  passwordResetConfirmInput,
  changeEmailInput,
  changePasswordInput,
  deleteAccountInput,
} from "@/modules/auth/domain/validation";
export type { AuthErrorCode } from "@/modules/auth/domain/errors";
export { updateProfileInput, recordClaimInput, recordBalanceInput } from "@/modules/tracking/domain/validation";
export type {
  BalanceDto,
  ClaimDto,
  DailyRewardDto,
  EligibilityDto,
  PlatformDetailDto,
  PlatformSummaryDto,
  ProfileDto,
  SponsoredLinkDto,
} from "@/modules/tracking/dto";

export type RoleDto = "user" | "admin";

export interface UserDto {
  id: string;
  email: string;
  role: RoleDto;
}

export interface CsrfResponse {
  csrfToken: string;
}
export interface UserResponse {
  user: UserDto;
}
export interface OkResponse {
  ok: true;
}
export interface ErrorResponse {
  error: { code: string; message: string; details?: { fields?: Record<string, string>; retryAfterSeconds?: number } };
}

export interface ProfileResponse {
  profile: import("@/modules/tracking/dto").ProfileDto;
}
export interface PlatformListResponse {
  /** Eligibility is evaluated for this state; null when the user has not chosen one. */
  jurisdictionCode: string | null;
  platforms: import("@/modules/tracking/dto").PlatformSummaryDto[];
}
export interface PlatformDetailResponse {
  platform: import("@/modules/tracking/dto").PlatformDetailDto;
}
export interface ClaimResponse {
  claim: import("@/modules/tracking/dto").ClaimDto;
}
export interface BalancesResponse {
  balances: import("@/modules/tracking/dto").BalanceDto[];
}

export const API_V1 = {
  csrf: "/api/v1/auth/csrf",
  register: "/api/v1/auth/register",
  login: "/api/v1/auth/login",
  logout: "/api/v1/auth/logout",
  session: "/api/v1/auth/session",
  passwordResetRequest: "/api/v1/auth/password-reset/request",
  passwordResetConfirm: "/api/v1/auth/password-reset/confirm",
  accountEmail: "/api/v1/account/email",
  accountPassword: "/api/v1/account/password",
  account: "/api/v1/account",
  profile: "/api/v1/me/profile",
  platforms: "/api/v1/platforms",
  platform: (slug: string) => `/api/v1/platforms/${encodeURIComponent(slug)}`,
  claims: "/api/v1/me/claims",
  claim: (id: string) => `/api/v1/me/claims/${encodeURIComponent(id)}`,
  balances: "/api/v1/me/balances",
} as const;
