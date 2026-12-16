import "dotenv/config";
import { randomBytes } from "node:crypto";
import postgres from "postgres";
import type { TestProject } from "vitest/node";
import { runMigrations } from "../src/db/migrate";

/**
 * Creates a throwaway database for this test run, migrates it from empty, and drops it afterwards.
 * Needs a role with CREATEDB: TEST_DATABASE_URL, or DATABASE_URL as a fallback.
 */
export default async function setup(project: TestProject) {
  const base = process.env.TEST_DATABASE_URL ?? process.env.DATABASE_URL;
  if (!base) throw new Error("Set DATABASE_URL or TEST_DATABASE_URL to run tests");
  const name = `sweeprewards_test_${Date.now()}_${randomBytes(3).toString("hex")}`;
  const adminUrl = new URL(base);
  adminUrl.pathname = "/postgres";
  const admin = postgres(adminUrl.toString(), { max: 1, onnotice: () => {} });
  await admin.unsafe(`CREATE DATABASE "${name}"`);
  const testUrl = new URL(base);
  testUrl.pathname = `/${name}`;
  await runMigrations(testUrl.toString());
  project.provide("testDatabaseUrl", testUrl.toString());

  return async () => {
    await admin.unsafe(`DROP DATABASE IF EXISTS "${name}" WITH (FORCE)`);
    await admin.end();
  };
}

declare module "vitest" {
  export interface ProvidedContext {
    testDatabaseUrl: string;
  }
}
