export type AuthErrorCode =
  | "invalid_credentials"
  | "email_taken"
  | "invalid_token"
  | "unauthenticated"
  | "forbidden"
  | "rate_limited"
  | "validation_failed"
  | "csrf_failed"
  | "not_found"
  | "conflict";

const STATUS: Record<AuthErrorCode, number> = {
  invalid_credentials: 401,
  email_taken: 409,
  invalid_token: 400,
  unauthenticated: 401,
  forbidden: 403,
  rate_limited: 429,
  validation_failed: 400,
  csrf_failed: 403,
  not_found: 404,
  conflict: 409,
};

export class AuthError extends Error {
  readonly status: number;
  constructor(
    readonly code: AuthErrorCode,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
    this.name = "AuthError";
    this.status = STATUS[code];
  }
}
