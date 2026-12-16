import { sql } from "drizzle-orm";
import type { Db } from "@/db/client";
import { decideRateLimit, type RateLimitDecision, type RateLimitRule } from "./domain/policy";
import { hashToken } from "./domain/tokens";
import { AuthError } from "./domain/errors";

/**
 * Atomically count one attempt for (rule, subject) in a fixed window and return the decision.
 * The subject (IP, email, user id) is hashed so raw identifiers are not stored in this table.
 */
export async function consumeRateLimit(
  db: Db,
  rule: RateLimitRule,
  subject: string,
  now: Date,
): Promise<RateLimitDecision> {
  const key = `${rule.name}:${hashToken(subject)}`;
  const windowFloor = new Date(now.getTime() - rule.windowMs);
  const rows = await db.execute<{ window_start: Date | string; count: number }>(sql`
    INSERT INTO rate_limits (key, window_start, count)
    VALUES (${key}, ${now.toISOString()}::timestamptz, 1)
    ON CONFLICT (key) DO UPDATE SET
      count = CASE WHEN rate_limits.window_start <= ${windowFloor.toISOString()}::timestamptz
                   THEN 1 ELSE rate_limits.count + 1 END,
      window_start = CASE WHEN rate_limits.window_start <= ${windowFloor.toISOString()}::timestamptz
                   THEN EXCLUDED.window_start ELSE rate_limits.window_start END
    RETURNING window_start, count
  `);
  const row = rows[0];
  if (!row) throw new Error("rate limit upsert returned no row");
  return decideRateLimit(rule, { windowStart: new Date(row.window_start), count: Number(row.count) }, now);
}

/** Throws a 429 AuthError when over the limit. */
export async function enforceRateLimit(db: Db, rule: RateLimitRule, subject: string, now: Date): Promise<void> {
  const decision = await consumeRateLimit(db, rule, subject, now);
  if (!decision.allowed) {
    throw new AuthError("rate_limited", "Too many attempts. Please try again later.", {
      retryAfterSeconds: decision.retryAfterSeconds,
    });
  }
}
