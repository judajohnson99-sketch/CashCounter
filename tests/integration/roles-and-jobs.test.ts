import { count, eq } from "drizzle-orm";
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { getDb } from "@/db/client";
import { passwordResetTokens, rateLimits, sessions, users } from "@/db/schema";
import { createAdmin } from "@/modules/auth/service";
import { defineRoute } from "@/server/route";
import { resetDb, STRONG_PASSWORD, TestClient, installMemoryMailer } from "../helpers";
import { loginUser, registerUser } from "./flows";
import * as r from "./routes";

installMemoryMailer();
beforeEach(resetDb);

const adminOnly = defineRoute("admin", async (ctx) => ({ hello: ctx.session!.user.email }));

describe("roles", () => {
  it("createAdmin (CLI path) creates an admin who can use admin routes; users get 403", async () => {
    const res = await createAdmin({ db: getDb(), now: () => new Date() }, "boss@example.com", STRONG_PASSWORD);
    expect(res.created).toBe(true);
    const admin = await loginUser("boss@example.com");
    expect((await admin.call(adminOnly, "GET", "/x")).status).toBe(200);

    const { client: user } = await registerUser("user@example.com");
    expect((await user.call(adminOnly, "GET", "/x")).status).toBe(403);
    expect((await new TestClient().call(adminOnly, "GET", "/x")).status).toBe(401);
  });

  it("createAdmin refuses an existing email unless promoting", async () => {
    const { user } = await registerUser("user@example.com");
    const deps = { db: getDb(), now: () => new Date() };
    await expect(createAdmin(deps, "user@example.com", STRONG_PASSWORD)).rejects.toThrow(/already exists/);
    await createAdmin(deps, "user@example.com", "", { promoteExisting: true });
    expect((await getDb().query.users.findFirst({ where: eq(users.id, user.id) }))?.role).toBe("admin");
  });
});

describe("cron cleanup job", () => {
  const secret = "test-cron-secret-that-is-at-least-32-chars";

  it("rejects requests without the bearer secret", async () => {
    expect((await new TestClient().call(r.cronCleanupGet, "GET", "/x")).status).toBe(401);
    expect((await new TestClient().call(r.cronCleanupGet, "GET", "/x", { headers: { authorization: "Bearer wrong" } })).status).toBe(401);
  });

  it("deletes only expired auth data and is idempotent", async () => {
    const { user } = await registerUser("live@example.com");
    const db = getDb();
    const past = new Date(Date.now() - 1000);
    await db.insert(sessions).values({ id: "expired-session", userId: user.id, expiresAt: past });
    await db.insert(passwordResetTokens).values({ id: "expired-token", userId: user.id, expiresAt: past });
    await db.insert(rateLimits).values({ key: "old", windowStart: new Date(Date.now() - 2 * 86_400_000), count: 3 });

    const headers = { authorization: `Bearer ${secret}` };
    const first = await new TestClient().call<{ deleted: Record<string, number> }>(r.cronCleanupPost, "POST", "/x", { headers });
    expect(first.status).toBe(200);
    expect(first.body.deleted).toMatchObject({ sessions: 1, resetTokens: 1 });
    expect(first.body.deleted.rateLimits).toBeGreaterThanOrEqual(1);
    const second = await new TestClient().call<{ deleted: Record<string, number> }>(r.cronCleanupGet, "GET", "/x", { headers });
    expect(second.body.deleted).toEqual({ sessions: 0, resetTokens: 0, rateLimits: 0 });
    // The live session survived.
    expect((await db.select({ n: count() }).from(sessions).where(eq(sessions.userId, user.id)))[0]?.n).toBe(1);
  });
});

describe("route policy", () => {
  function routeFiles(dir: string): string[] {
    return readdirSync(dir).flatMap((name) => {
      const p = path.join(dir, name);
      if (statSync(p).isDirectory()) return routeFiles(p);
      return name === "route.ts" ? [p] : [];
    });
  }

  it("every /api route is versioned under /api/v1 and declared through defineRoute", () => {
    const files = routeFiles(path.resolve("src/app/api"));
    expect(files.length).toBeGreaterThan(0);
    for (const f of files) {
      expect(f).toContain(`${path.sep}api${path.sep}v1${path.sep}`);
      const src = readFileSync(f, "utf8");
      expect(src, f).toMatch(/defineRoute\(\s*"(public|user|admin|cron)"/);
      expect(src, f).not.toMatch(/export (async )?function (GET|POST|PUT|PATCH|DELETE)/);
    }
  });
});
