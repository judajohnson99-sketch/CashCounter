/**
 * Idempotent seed.
 * 1. Platform data from db/seed/platforms/*.json (validated by schema, upsert by slug; see
 *    src/modules/platforms/seed-loader.ts). Platform facts live only in those files and the database.
 * 2. Optionally demo@example.com when SEED_DEMO_USER_PASSWORD is set (refused in production).
 */
import "dotenv/config";
import path from "node:path";
import { count, eq } from "drizzle-orm";
import { createDb } from "../src/db/client";
import {
  platforms,
  platformSources,
  redemptionRules,
  referralPrograms,
  rewardRules,
  sources,
  stateRules,
  users,
} from "../src/db/schema";
import { hashPassword } from "../src/modules/auth/password";
import { loadSeedDirectory } from "../src/modules/platforms/seed-loader";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is not set");
  process.exit(1);
}
const seedDir = path.resolve(import.meta.dirname, "../db/seed/platforms");
const { db, close } = createDb(url, { max: 1 });
try {
  const summaries = await loadSeedDirectory(db, seedDir);
  for (const s of summaries) {
    console.log(
      `platform ${s.slug}: reward=${s.rewardRules} redemption=${s.redemptionRules} state=${s.stateRules} referral=${s.referralPrograms} sources=${s.sources}` +
        (s.unmanaged > 0 ? ` (unmanaged rows kept: ${s.unmanaged})` : ""),
    );
  }
  const totals: Record<string, number> = {};
  for (const [name, table] of Object.entries({ platforms, sources, platformSources, rewardRules, redemptionRules, stateRules, referralPrograms })) {
    const [r] = await db.select({ n: count() }).from(table);
    totals[name] = r?.n ?? 0;
  }
  console.log("table totals:", JSON.stringify(totals));

  const demoPassword = process.env.SEED_DEMO_USER_PASSWORD;
  if (!demoPassword) {
    console.log("No demo user (set SEED_DEMO_USER_PASSWORD to create one).");
  } else if (process.env.NODE_ENV === "production") {
    console.error("Refusing to create a demo user in production.");
    process.exitCode = 1;
  } else {
    await seedDemoUser(demoPassword);
  }
} finally {
  await close();
}

async function seedDemoUser(demoPassword: string) {
  const email = "demo@example.com";
  const existing = await db.query.users.findFirst({ where: eq(users.email, email) });
  if (existing) {
    console.log(`Demo user ${email} already exists.`);
  } else {
    const now = new Date();
    await db.insert(users).values({ email, passwordHash: await hashPassword(demoPassword), ageConfirmedAt: now });
    console.log(`Created demo user ${email}.`);
  }
}
