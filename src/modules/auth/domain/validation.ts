import { z } from "zod";

/** Pure input validation for auth flows. No framework or database imports. */

export const PASSWORD_MIN_LENGTH = 12;
export const PASSWORD_MAX_LENGTH = 256;

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export const emailSchema = z
  .string()
  .trim()
  .max(254, "Email is too long")
  .pipe(z.email("Enter a valid email address"))
  .transform(normalizeEmail);

export const newPasswordSchema = z
  .string()
  .min(PASSWORD_MIN_LENGTH, `Password must be at least ${PASSWORD_MIN_LENGTH} characters`)
  .max(PASSWORD_MAX_LENGTH, `Password must be at most ${PASSWORD_MAX_LENGTH} characters`)
  .refine((p) => p.trim().length > 0, "Password cannot be only whitespace");

/** Existing passwords are only length-bounded so hashing cost stays bounded. */
export const existingPasswordSchema = z.string().min(1, "Password is required").max(PASSWORD_MAX_LENGTH);

export const registerInput = z.strictObject({
  email: emailSchema,
  password: newPasswordSchema,
  ageConfirmed: z.literal(true, { error: "You must confirm you are at least 18 years old" }),
});

export const loginInput = z.strictObject({
  email: emailSchema,
  password: existingPasswordSchema,
});

export const passwordResetRequestInput = z.strictObject({ email: emailSchema });

export const passwordResetConfirmInput = z.strictObject({
  token: z.string().min(20).max(200),
  newPassword: newPasswordSchema,
});

export const changeEmailInput = z.strictObject({
  newEmail: emailSchema,
  currentPassword: existingPasswordSchema,
});

export const changePasswordInput = z.strictObject({
  currentPassword: existingPasswordSchema,
  newPassword: newPasswordSchema,
});

export const deleteAccountInput = z.strictObject({
  currentPassword: existingPasswordSchema,
  confirm: z.literal("DELETE", { error: 'Type "DELETE" to confirm' }),
});

export type RegisterInput = z.infer<typeof registerInput>;
export type LoginInput = z.infer<typeof loginInput>;
export type PasswordResetConfirmInput = z.infer<typeof passwordResetConfirmInput>;
export type ChangeEmailInput = z.infer<typeof changeEmailInput>;
export type ChangePasswordInput = z.infer<typeof changePasswordInput>;
export type DeleteAccountInput = z.infer<typeof deleteAccountInput>;
