import { afterAll, inject } from "vitest";
import { closeDb } from "@/db/client";

process.env.DATABASE_URL = inject("testDatabaseUrl");
process.env.APP_URL = "http://localhost:3000";
process.env.TRUST_PROXY = "true";
process.env.MAIL_DRIVER = "console";
process.env.CRON_SECRET = "test-cron-secret-that-is-at-least-32-chars";

afterAll(async () => {
  await closeDb();
});
