/**
 * Web server for Playwright: a fresh throwaway database per run, then `next start` against it.
 * Requires `npm run build` first. The database is dropped when Playwright stops the server.
 */
import "dotenv/config";
import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import postgres from "postgres";
import { runMigrations } from "../src/db/migrate";

const base = process.env.TEST_DATABASE_URL ?? process.env.DATABASE_URL;
if (!base) throw new Error("Set DATABASE_URL or TEST_DATABASE_URL");
const name = `sweeprewards_e2e_${Date.now()}_${randomBytes(3).toString("hex")}`;
const adminUrl = new URL(base);
adminUrl.pathname = "/postgres";
const admin = postgres(adminUrl.toString(), { max: 1, onnotice: () => {} });
// Playwright may hard-kill this process before cleanup runs, so drop leftovers from earlier runs.
// No FORCE: a database still used by a concurrent run refuses the drop and is skipped.
const stale = await admin<{ datname: string }[]>`SELECT datname FROM pg_database WHERE datname LIKE 'sweeprewards_e2e_%'`;
for (const { datname } of stale) {
  await admin.unsafe(`DROP DATABASE IF EXISTS "${datname}"`).catch(() => {});
}
await admin.unsafe(`CREATE DATABASE "${name}"`);
const dbUrl = new URL(base);
dbUrl.pathname = `/${name}`;
await runMigrations(dbUrl.toString());

const port = process.env.E2E_PORT ?? "3100";
const child = spawn("npx", ["next", "start", "-p", port], {
  stdio: "inherit",
  env: { ...process.env, DATABASE_URL: dbUrl.toString(), MAIL_DRIVER: "console" },
});

let stopping = false;
async function stop() {
  if (stopping) return;
  stopping = true;
  child.kill("SIGTERM");
  await admin.unsafe(`DROP DATABASE IF EXISTS "${name}" WITH (FORCE)`).catch(() => {});
  await admin.end();
  process.exit(0);
}
process.on("SIGTERM", stop);
process.on("SIGINT", stop);
child.on("exit", stop);
