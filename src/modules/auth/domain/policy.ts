/** Pure time and limit policies for auth. Durations in milliseconds; instants are UTC Date values. */

export const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
/** Sessions are extended when less than this much lifetime remains (sliding expiry). */
export const SESSION_RENEW_THRESHOLD_MS = 15 * 24 * 60 * 60 * 1000;
export const PASSWORD_RESET_TTL_MS = 60 * 60 * 1000;

export function sessionExpiry(now: Date): Date {
  return new Date(now.getTime() + SESSION_TTL_MS);
}

export function isExpired(expiresAt: Date, now: Date): boolean {
  return expiresAt.getTime() <= now.getTime();
}

export function shouldRenewSession(expiresAt: Date, now: Date): boolean {
  return !isExpired(expiresAt, now) && expiresAt.getTime() - now.getTime() < SESSION_RENEW_THRESHOLD_MS;
}

export function passwordResetExpiry(now: Date): Date {
  return new Date(now.getTime() + PASSWORD_RESET_TTL_MS);
}

export interface RateLimitRule {
  /** Stable name, part of the storage key. */
  name: string;
  limit: number;
  windowMs: number;
}

const MIN = 60 * 1000;
const HOUR = 60 * MIN;

export const RATE_LIMITS = {
  loginByIp: { name: "login:ip", limit: 20, windowMs: 15 * MIN },
  loginByEmail: { name: "login:email", limit: 10, windowMs: 15 * MIN },
  registerByIp: { name: "register:ip", limit: 10, windowMs: HOUR },
  resetRequestByIp: { name: "reset-request:ip", limit: 10, windowMs: HOUR },
  resetRequestByEmail: { name: "reset-request:email", limit: 3, windowMs: HOUR },
  resetConfirmByIp: { name: "reset-confirm:ip", limit: 20, windowMs: 15 * MIN },
  accountByUser: { name: "account:user", limit: 10, windowMs: 15 * MIN },
} satisfies Record<string, RateLimitRule>;

export interface RateLimitState {
  windowStart: Date;
  count: number;
}

export interface RateLimitDecision {
  allowed: boolean;
  remaining: number;
  /** Seconds until the current window resets. */
  retryAfterSeconds: number;
}

/** Decide from the counter state *after* this attempt was counted. */
export function decideRateLimit(rule: RateLimitRule, state: RateLimitState, now: Date): RateLimitDecision {
  const resetAt = state.windowStart.getTime() + rule.windowMs;
  const retryAfterSeconds = Math.max(1, Math.ceil((resetAt - now.getTime()) / 1000));
  return {
    allowed: state.count <= rule.limit,
    remaining: Math.max(0, rule.limit - state.count),
    retryAfterSeconds,
  };
}
