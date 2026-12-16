import { and, eq, gt, lte, ne } from "drizzle-orm";
import type { Db } from "@/db/client";
import { passwordResetTokens, rateLimits, sessions, users, type Role, type User } from "@/db/schema";
import type { Mailer } from "@/modules/mailer/mailer";
import { AuthError } from "./domain/errors";
import { isExpired, passwordResetExpiry, sessionExpiry, shouldRenewSession } from "./domain/policy";
import { generateToken, hashToken } from "./domain/tokens";
import type {
  ChangeEmailInput,
  ChangePasswordInput,
  DeleteAccountInput,
  LoginInput,
  PasswordResetConfirmInput,
  RegisterInput,
} from "./domain/validation";
import { burnPasswordVerification, hashPassword, verifyPassword } from "./password";

/**
 * Auth use cases. Framework-free: takes its dependencies explicitly and knows nothing about HTTP.
 * Inputs are expected to be already validated by the schemas in ./domain/validation.
 */
export interface AuthDeps {
  db: Db;
  mailer: Mailer;
  now: () => Date;
  appUrl: string;
}

export interface PublicUser {
  id: string;
  email: string;
  role: Role;
}

export interface IssuedSession {
  token: string;
  expiresAt: Date;
}

export interface AuthResult {
  user: PublicUser;
  session: IssuedSession;
}

export interface ValidatedSession {
  user: PublicUser;
  sessionId: string;
  expiresAt: Date;
  /** True when the expiry was extended and the cookie should be re-sent. */
  renewed: boolean;
}

function toPublic(u: Pick<User, "id" | "email" | "role">): PublicUser {
  return { id: u.id, email: u.email, role: u.role };
}

function isUniqueViolation(err: unknown): boolean {
  const e = err as { code?: string; cause?: { code?: string } } | null;
  return e?.code === "23505" || e?.cause?.code === "23505";
}

export async function createSession(deps: AuthDeps, userId: string, db: Db = deps.db): Promise<IssuedSession> {
  const token = generateToken();
  const expiresAt = sessionExpiry(deps.now());
  await db.insert(sessions).values({ id: hashToken(token), userId, expiresAt, createdAt: deps.now() });
  return { token, expiresAt };
}

export async function register(deps: AuthDeps, input: RegisterInput): Promise<AuthResult> {
  const passwordHash = await hashPassword(input.password);
  const now = deps.now();
  try {
    return await deps.db.transaction(async (tx) => {
      const [user] = await tx
        .insert(users)
        .values({ email: input.email, passwordHash, role: "user", ageConfirmedAt: now, createdAt: now, updatedAt: now })
        .returning();
      if (!user) throw new Error("insert returned no user");
      const session = await createSession(deps, user.id, tx);
      return { user: toPublic(user), session };
    });
  } catch (err) {
    if (isUniqueViolation(err)) throw new AuthError("email_taken", "An account with this email already exists.");
    throw err;
  }
}

export async function login(deps: AuthDeps, input: LoginInput): Promise<AuthResult> {
  const user = await deps.db.query.users.findFirst({ where: eq(users.email, input.email) });
  if (!user) {
    await burnPasswordVerification(input.password);
    throw new AuthError("invalid_credentials", "Email or password is incorrect.");
  }
  if (!(await verifyPassword(user.passwordHash, input.password))) {
    throw new AuthError("invalid_credentials", "Email or password is incorrect.");
  }
  const session = await createSession(deps, user.id);
  return { user: toPublic(user), session };
}

export async function logout(deps: AuthDeps, token: string): Promise<void> {
  await deps.db.delete(sessions).where(eq(sessions.id, hashToken(token)));
}

export async function validateSession(
  deps: AuthDeps,
  token: string,
  opts: { renew?: boolean } = {},
): Promise<ValidatedSession | null> {
  const id = hashToken(token);
  const now = deps.now();
  const rows = await deps.db
    .select({ session: sessions, user: { id: users.id, email: users.email, role: users.role } })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .where(eq(sessions.id, id))
    .limit(1);
  const row = rows[0];
  if (!row) return null;
  if (isExpired(row.session.expiresAt, now)) {
    await deps.db.delete(sessions).where(eq(sessions.id, id));
    return null;
  }
  let expiresAt = row.session.expiresAt;
  let renewed = false;
  if (opts.renew !== false && shouldRenewSession(expiresAt, now)) {
    expiresAt = sessionExpiry(now);
    await deps.db.update(sessions).set({ expiresAt }).where(eq(sessions.id, id));
    renewed = true;
  }
  return { user: toPublic(row.user), sessionId: id, expiresAt, renewed };
}

/** Always resolves the same way whether or not the email exists, to avoid account enumeration. */
export async function requestPasswordReset(deps: AuthDeps, email: string): Promise<void> {
  const user = await deps.db.query.users.findFirst({ where: eq(users.email, email) });
  if (!user) return;
  const token = generateToken();
  const now = deps.now();
  await deps.db.transaction(async (tx) => {
    // Only the newest link is valid.
    await tx.delete(passwordResetTokens).where(eq(passwordResetTokens.userId, user.id));
    await tx
      .insert(passwordResetTokens)
      .values({ id: hashToken(token), userId: user.id, expiresAt: passwordResetExpiry(now), createdAt: now });
  });
  const link = `${deps.appUrl}/reset-password?token=${encodeURIComponent(token)}`;
  await deps.mailer.send({
    to: user.email,
    subject: "Reset your SweepRewards password",
    text:
      `Someone asked to reset the password for this SweepRewards account.\n\n` +
      `Open this link within 1 hour to choose a new password:\n${link}\n\n` +
      `If you did not ask for this, you can ignore this email.`,
  });
}

/** Sets a new password, consumes the token and signs out every session. */
export async function confirmPasswordReset(deps: AuthDeps, input: PasswordResetConfirmInput): Promise<void> {
  const id = hashToken(input.token);
  const now = deps.now();
  const passwordHash = await hashPassword(input.newPassword);
  await deps.db.transaction(async (tx) => {
    const [row] = await tx
      .delete(passwordResetTokens)
      .where(and(eq(passwordResetTokens.id, id), gt(passwordResetTokens.expiresAt, now)))
      .returning();
    if (!row) throw new AuthError("invalid_token", "This reset link is invalid or has expired.");
    await tx.update(users).set({ passwordHash, updatedAt: now }).where(eq(users.id, row.userId));
    await tx.delete(passwordResetTokens).where(eq(passwordResetTokens.userId, row.userId));
    await tx.delete(sessions).where(eq(sessions.userId, row.userId));
  });
}

async function requirePassword(deps: AuthDeps, userId: string, password: string): Promise<User> {
  const user = await deps.db.query.users.findFirst({ where: eq(users.id, userId) });
  if (!user) throw new AuthError("unauthenticated", "Please sign in again.");
  if (!(await verifyPassword(user.passwordHash, password))) {
    throw new AuthError("invalid_credentials", "Current password is incorrect.");
  }
  return user;
}

/** Changes the email and signs out every other session. The old address is notified. */
export async function changeEmail(
  deps: AuthDeps,
  userId: string,
  currentSessionId: string,
  input: ChangeEmailInput,
): Promise<PublicUser> {
  const user = await requirePassword(deps, userId, input.currentPassword);
  if (user.email === input.newEmail) return toPublic(user);
  let updated: User | undefined;
  try {
    updated = await deps.db.transaction(async (tx) => {
      const [u] = await tx
        .update(users)
        .set({ email: input.newEmail, updatedAt: deps.now() })
        .where(eq(users.id, userId))
        .returning();
      await tx.delete(sessions).where(and(eq(sessions.userId, userId), ne(sessions.id, currentSessionId)));
      return u;
    });
  } catch (err) {
    if (isUniqueViolation(err)) throw new AuthError("email_taken", "An account with this email already exists.");
    throw err;
  }
  if (!updated) throw new AuthError("unauthenticated", "Please sign in again.");
  await deps.mailer.send({
    to: user.email,
    subject: "Your SweepRewards email was changed",
    text: `The email on your SweepRewards account was changed to ${updated.email}. If this was not you, reset your password now.`,
  });
  return toPublic(updated);
}

/** Changes the password, signs out every session (including this one) and issues a fresh session. */
export async function changePassword(deps: AuthDeps, userId: string, input: ChangePasswordInput): Promise<AuthResult> {
  const user = await requirePassword(deps, userId, input.currentPassword);
  const passwordHash = await hashPassword(input.newPassword);
  return deps.db.transaction(async (tx) => {
    await tx.update(users).set({ passwordHash, updatedAt: deps.now() }).where(eq(users.id, userId));
    await tx.delete(sessions).where(eq(sessions.userId, userId));
    await tx.delete(passwordResetTokens).where(eq(passwordResetTokens.userId, userId));
    const session = await createSession(deps, userId, tx);
    return { user: toPublic(user), session };
  });
}

/** Hard delete. Sessions and reset tokens go with it through ON DELETE CASCADE. */
export async function deleteAccount(deps: AuthDeps, userId: string, input: DeleteAccountInput): Promise<void> {
  await requirePassword(deps, userId, input.currentPassword);
  await deps.db.delete(users).where(eq(users.id, userId));
}

/** Creates an admin. Only reachable from the CLI script, never from an HTTP route. */
export async function createAdmin(
  deps: Pick<AuthDeps, "db" | "now">,
  email: string,
  password: string,
  opts: { promoteExisting?: boolean } = {},
): Promise<{ id: string; created: boolean }> {
  const existing = await deps.db.query.users.findFirst({ where: eq(users.email, email) });
  if (existing) {
    if (!opts.promoteExisting) throw new Error(`A user with email ${email} already exists (use --promote).`);
    await deps.db.update(users).set({ role: "admin", updatedAt: deps.now() }).where(eq(users.id, existing.id));
    return { id: existing.id, created: false };
  }
  const now = deps.now();
  const [user] = await deps.db
    .insert(users)
    .values({ email, passwordHash: await hashPassword(password), role: "admin", ageConfirmedAt: now, createdAt: now, updatedAt: now })
    .returning({ id: users.id });
  if (!user) throw new Error("insert returned no user");
  return { id: user.id, created: true };
}

/** Removes expired sessions, reset tokens and stale rate-limit windows. Idempotent. */
export async function cleanupExpiredAuthData(
  deps: Pick<AuthDeps, "db" | "now">,
  rateLimitRetentionMs = 24 * 60 * 60 * 1000,
): Promise<{ sessions: number; resetTokens: number; rateLimits: number }> {
  const now = deps.now();
  const s = await deps.db.delete(sessions).where(lte(sessions.expiresAt, now)).returning({ id: sessions.id });
  const r = await deps.db
    .delete(passwordResetTokens)
    .where(lte(passwordResetTokens.expiresAt, now))
    .returning({ id: passwordResetTokens.id });
  const rl = await deps.db
    .delete(rateLimits)
    .where(lte(rateLimits.windowStart, new Date(now.getTime() - rateLimitRetentionMs)))
    .returning({ key: rateLimits.key });
  return { sessions: s.length, resetTokens: r.length, rateLimits: rl.length };
}
