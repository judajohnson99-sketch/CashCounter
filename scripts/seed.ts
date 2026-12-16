/**
 * Idempotent development seed. Phase 1 has no reference data.
 * Platform facts are never seeded from code; they arrive with sources in later phases.
 * Optionally creates demo@example.com when SEED_DEMO_USER_PASSWORD is set (refused in production).
 */
import "dotenv/config";
import { eq } from "drizzle-orm";
import { createDb } from "../src/db/client";
import { users } from "../src/db/schema";
import { hashPassword } from "../src/modules/auth/password";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is not set");
  process.exit(1);
}
const demoPassword = process.env.SEED_DEMO_USER_PASSWORD;
if (!demoPassword) {
  console.log("Nothing to seed in Phase 1 (set SEED_DEMO_USER_PASSWORD to create a demo user).");
  process.exit(0);
}
if (process.env.NODE_ENV === "production") {
  console.error("Refusing to create a demo user in production.");
  process.exit(1);
}
const { db, close } = createDb(url, { max: 1 });
try {
  const email = "demo@example.com";
  const existing = await db.query.users.findFirst({ where: eq(users.email, email) });
  if (existing) {
    console.log(`Demo user ${email} already exists.`);
  } else {
    const now = new Date();
    await db.insert(users).values({ email, passwordHash: await hashPassword(demoPassword), ageConfirmedAt: now });
    console.log(`Created demo user ${email}.`);
  }
} finally {
  await close();
}
