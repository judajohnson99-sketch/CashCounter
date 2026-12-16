import type { Db } from "@/db/client";
import { cleanupExpiredAuthData } from "@/modules/auth/service";

/**
 * Background job: delete expired sessions, reset tokens and old rate-limit windows.
 * Plain idempotent function; callable from the HTTP cron route or a pg-boss worker.
 */
export function runCleanupAuthJob(db: Db, now: Date = new Date()) {
  return cleanupExpiredAuthData({ db, now: () => now });
}
