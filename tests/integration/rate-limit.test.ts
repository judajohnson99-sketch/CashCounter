import { beforeEach, describe, expect, it } from "vitest";
import { getDb } from "@/db/client";
import { RATE_LIMITS } from "@/modules/auth/domain/policy";
import { consumeRateLimit } from "@/modules/auth/rate-limit";
import { resetDb, STRONG_PASSWORD, TestClient, installMemoryMailer } from "../helpers";
import { registerUser } from "./flows";
import * as r from "./routes";

installMemoryMailer();
beforeEach(resetDb);

describe("consumeRateLimit (storage)", () => {
  const rule = { name: "test", limit: 2, windowMs: 60_000 };
  it("counts within a window, blocks over the limit and resets after the window", async () => {
    const db = getDb();
    const t0 = new Date("2026-01-01T00:00:00Z");
    expect((await consumeRateLimit(db, rule, "s", t0)).allowed).toBe(true);
    expect((await consumeRateLimit(db, rule, "s", new Date(t0.getTime() + 1000))).allowed).toBe(true);
    const blocked = await consumeRateLimit(db, rule, "s", new Date(t0.getTime() + 2000));
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBe(58);
    // Other subjects are independent.
    expect((await consumeRateLimit(db, rule, "other", new Date(t0.getTime() + 2000))).allowed).toBe(true);
    // A new window starts once the old one has elapsed.
    expect((await consumeRateLimit(db, rule, "s", new Date(t0.getTime() + 60_000))).allowed).toBe(true);
  });

  it("counts concurrent attempts atomically", async () => {
    const db = getDb();
    const now = new Date();
    const results = await Promise.all(Array.from({ length: 10 }, () => consumeRateLimit(db, { ...rule, limit: 5 }, "race", now)));
    expect(results.filter((d) => d.allowed)).toHaveLength(5);
  });
});

describe("auth route rate limits", () => {
  it("limits login attempts per IP and returns 429 with Retry-After", async () => {
    const attacker = new TestClient();
    const limit = RATE_LIMITS.loginByIp.limit;
    for (let i = 0; i < limit; i++) {
      const res = await attacker.call(r.login, "POST", "/x", { body: { email: `u${i}@example.com`, password: "nope" } });
      expect(res.status).toBe(401);
    }
    const blocked = await attacker.call<{ error: { code: string } }>(r.login, "POST", "/x", { body: { email: "x@example.com", password: "nope" } });
    expect(blocked.status).toBe(429);
    expect(blocked.body.error.code).toBe("rate_limited");
    expect(Number(blocked.headers.get("retry-after"))).toBeGreaterThan(0);
  });

  it("limits login attempts per account across IPs, and blocks even the right password", async () => {
    await registerUser("target@example.com");
    const limit = RATE_LIMITS.loginByEmail.limit;
    for (let i = 0; i < limit; i++) {
      expect((await new TestClient().call(r.login, "POST", "/x", { body: { email: "target@example.com", password: "nope" } })).status).toBe(401);
    }
    const res = await new TestClient().call(r.login, "POST", "/x", { body: { email: "target@example.com", password: STRONG_PASSWORD } });
    expect(res.status).toBe(429);
    // Another account from a fresh IP is unaffected.
    await registerUser("other@example.com");
    expect((await new TestClient().call(r.login, "POST", "/x", { body: { email: "other@example.com", password: STRONG_PASSWORD } })).status).toBe(200);
  });

  it("limits registrations per IP", async () => {
    const c = new TestClient();
    const limit = RATE_LIMITS.registerByIp.limit;
    for (let i = 0; i < limit; i++) {
      const res = await c.call(r.register, "POST", "/x", { body: { email: `r${i}@example.com`, password: STRONG_PASSWORD, ageConfirmed: true } });
      expect(res.status).toBe(201);
    }
    expect((await c.call(r.register, "POST", "/x", { body: { email: "rx@example.com", password: STRONG_PASSWORD, ageConfirmed: true } })).status).toBe(429);
  });

  it("limits password reset requests per email", async () => {
    await registerUser("reset@example.com");
    const limit = RATE_LIMITS.resetRequestByEmail.limit;
    for (let i = 0; i < limit; i++) {
      expect((await new TestClient().call(r.resetRequest, "POST", "/x", { body: { email: "reset@example.com" } })).status).toBe(202);
    }
    expect((await new TestClient().call(r.resetRequest, "POST", "/x", { body: { email: "reset@example.com" } })).status).toBe(429);
  });

  it("limits password reset confirmations per IP", async () => {
    const c = new TestClient();
    const limit = RATE_LIMITS.resetConfirmByIp.limit;
    for (let i = 0; i < limit; i++) {
      expect((await c.call(r.resetConfirm, "POST", "/x", { body: { token: "x".repeat(43), newPassword: "a brand new passphrase" } })).status).toBe(400);
    }
    expect((await c.call(r.resetConfirm, "POST", "/x", { body: { token: "x".repeat(43), newPassword: "a brand new passphrase" } })).status).toBe(429);
  });

  it("limits sensitive account actions per user (password guessing on change password)", async () => {
    const { client } = await registerUser("acct@example.com");
    const limit = RATE_LIMITS.accountByUser.limit;
    for (let i = 0; i < limit; i++) {
      expect((await client.call(r.changePassword, "PATCH", "/x", { body: { currentPassword: "guess", newPassword: "a brand new passphrase" } })).status).toBe(401);
    }
    expect((await client.call(r.changePassword, "PATCH", "/x", { body: { currentPassword: STRONG_PASSWORD, newPassword: "a brand new passphrase" } })).status).toBe(429);
  });
});
