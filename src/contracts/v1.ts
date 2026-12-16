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
} as const;
