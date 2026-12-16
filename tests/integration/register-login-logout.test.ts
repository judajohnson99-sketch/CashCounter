import { count, eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import { getDb } from "@/db/client";
import { sessions, users } from "@/db/schema";
import { resetDb, STRONG_PASSWORD, TestClient } from "../helpers";
import { loginUser, registerUser, whoami } from "./flows";
import * as r from "./routes";

beforeEach(resetDb);

describe("register", () => {
  it("creates a user with role user, hashes with argon2id and signs in with an httpOnly cookie", async () => {
    const client = new TestClient();
    const res = await client.call<{ user: { email: string; role: string } }>(r.register, "POST", "/api/v1/auth/register", {
      body: { email: "New@Example.com", password: STRONG_PASSWORD, ageConfirmed: true },
    });
    expect(res.status).toBe(201);
    expect(res.body.user).toMatchObject({ email: "new@example.com", role: "user" });
    const cookie = res.setCookies.find((c) => c.startsWith("sr_session="));
    expect(cookie).toBeDefined();
    expect(cookie).toContain("HttpOnly");
    expect(cookie).toContain("SameSite=Lax");

    const row = await getDb().query.users.findFirst({ where: eq(users.email, "new@example.com") });
    expect(row?.passwordHash.startsWith("$argon2id$")).toBe(true);
    expect(row?.passwordHash).not.toContain(STRONG_PASSWORD);
    expect(row?.ageConfirmedAt).toBeInstanceOf(Date);

    // The cookie holds the raw token; the database only holds its hash.
    const [s] = await getDb().select().from(sessions);
    expect(s?.id).not.toBe(client.jar.get("sr_session"));

    expect((await whoami(client)).body.user?.email).toBe("new@example.com");
  });

  it("requires the 18+ confirmation", async () => {
    const res = await new TestClient().call<{ error: { code: string; details: { fields: Record<string, string> } } }>(
      r.register, "POST", "/api/v1/auth/register",
      { body: { email: "a@example.com", password: STRONG_PASSWORD, ageConfirmed: false } },
    );
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("validation_failed");
    expect(res.body.error.details.fields.ageConfirmed).toMatch(/18/);
    expect((await getDb().select({ n: count() }).from(users))[0]?.n).toBe(0);
  });

  it("cannot self-assign the admin role", async () => {
    const res = await new TestClient().call(r.register, "POST", "/api/v1/auth/register", {
      body: { email: "a@example.com", password: STRONG_PASSWORD, ageConfirmed: true, role: "admin" },
    });
    expect(res.status).toBe(400);
    expect((await getDb().select({ n: count() }).from(users))[0]?.n).toBe(0);
  });

  it("rejects a weak password and an invalid email", async () => {
    const c = new TestClient();
    expect((await c.call(r.register, "POST", "/x", { body: { email: "a@example.com", password: "short", ageConfirmed: true } })).status).toBe(400);
    expect((await c.call(r.register, "POST", "/x", { body: { email: "nope", password: STRONG_PASSWORD, ageConfirmed: true } })).status).toBe(400);
  });

  it("rejects non-JSON and malformed bodies", async () => {
    const c = new TestClient();
    expect((await c.call(r.register, "POST", "/x", { rawBody: "email=a", headers: { "content-type": "application/x-www-form-urlencoded" } })).status).toBe(400);
    expect((await c.call(r.register, "POST", "/x", { rawBody: "{bad", headers: { "content-type": "application/json" } })).status).toBe(400);
    expect((await c.call(r.register, "POST", "/x", { rawBody: JSON.stringify({ x: "y".repeat(20_000) }), headers: { "content-type": "application/json" } })).status).toBe(400);
  });

  it("rejects a duplicate email case-insensitively", async () => {
    await registerUser("dup@example.com");
    const res = await new TestClient().call<{ error: { code: string } }>(r.register, "POST", "/x", {
      body: { email: "DUP@example.com", password: STRONG_PASSWORD, ageConfirmed: true },
    });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe("email_taken");
  });
});

describe("CSRF", () => {
  it("rejects mutating requests without a CSRF token", async () => {
    const res = await new TestClient().call<{ error: { code: string } }>(r.register, "POST", "/x", {
      body: { email: "a@example.com", password: STRONG_PASSWORD, ageConfirmed: true },
      noCsrf: true,
    });
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("csrf_failed");
  });

  it("rejects a foreign Origin even with a valid token", async () => {
    const res = await new TestClient().call(r.register, "POST", "/x", {
      body: { email: "a@example.com", password: STRONG_PASSWORD, ageConfirmed: true },
      headers: { origin: "https://evil.example" },
    });
    expect(res.status).toBe(403);
  });

  it("rejects a token that does not match this browser's cookie", async () => {
    const victim = new TestClient();
    const attacker = new TestClient();
    const attackerToken = await attacker.ensureCsrf();
    await victim.ensureCsrf();
    const res = await victim.call(r.register, "POST", "/x", {
      body: { email: "a@example.com", password: STRONG_PASSWORD, ageConfirmed: true },
      headers: { "x-csrf-token": attackerToken },
    });
    expect(res.status).toBe(403);
  });

  it("protects logout from cross-site requests", async () => {
    const { client } = await registerUser("csrf-logout@example.com");
    expect((await client.call(r.logout, "POST", "/x", { noCsrf: true })).status).toBe(403);
    expect((await whoami(client)).status).toBe(200);
  });
});

describe("login", () => {
  it("signs in with correct credentials (email case-insensitive)", async () => {
    await registerUser("log@example.com");
    const client = await loginUser("LOG@example.com");
    expect((await whoami(client)).body.user?.email).toBe("log@example.com");
  });

  it("gives the same error for a wrong password and an unknown email", async () => {
    await registerUser("log@example.com");
    const a = await new TestClient().call<{ error: { code: string; message: string } }>(r.login, "POST", "/x", {
      body: { email: "log@example.com", password: "wrong password here" },
    });
    const b = await new TestClient().call<{ error: { code: string; message: string } }>(r.login, "POST", "/x", {
      body: { email: "nobody@example.com", password: "wrong password here" },
    });
    expect(a.status).toBe(401);
    expect(b.status).toBe(401);
    expect(a.body.error).toEqual(b.body.error);
    expect(a.setCookies.some((c) => c.startsWith("sr_session="))).toBe(false);
  });

  it("replaces a session the browser already carried (no fixation)", async () => {
    const { client } = await registerUser("fix@example.com");
    const before = client.jar.get("sr_session");
    await loginUser("fix@example.com", STRONG_PASSWORD, client);
    expect(client.jar.get("sr_session")).not.toBe(before);
    const stale = new TestClient();
    stale.jar.set("sr_session", before!);
    expect((await whoami(stale)).status).toBe(401);
  });
});

describe("logout", () => {
  it("deletes the session server-side and clears the cookie", async () => {
    const { client } = await registerUser("out@example.com");
    const token = client.jar.get("sr_session")!;
    const res = await client.call(r.logout, "POST", "/api/v1/auth/logout");
    expect(res.status).toBe(200);
    expect(res.setCookies.some((c) => c.startsWith("sr_session=;") && c.includes("Max-Age=0"))).toBe(true);
    expect(client.jar.has("sr_session")).toBe(false);

    // Replaying the old cookie no longer works.
    const replay = new TestClient();
    replay.jar.set("sr_session", token);
    expect((await whoami(replay)).status).toBe(401);
    expect((await getDb().select({ n: count() }).from(sessions))[0]?.n).toBe(0);
  });

  it("only ends the current session, not other devices", async () => {
    const { client: a } = await registerUser("two@example.com");
    const b = await loginUser("two@example.com");
    await a.call(r.logout, "POST", "/x");
    expect((await whoami(a)).status).toBe(401);
    expect((await whoami(b)).status).toBe(200);
  });
});

describe("session", () => {
  it("returns 401 without a cookie or with a garbage cookie", async () => {
    expect((await whoami(new TestClient())).status).toBe(401);
    const c = new TestClient();
    c.jar.set("sr_session", "garbage");
    expect((await whoami(c)).status).toBe(401);
  });

  it("rejects and deletes an expired session", async () => {
    const { client } = await registerUser("exp@example.com");
    await getDb().update(sessions).set({ expiresAt: new Date(Date.now() - 1000) });
    expect((await whoami(client)).status).toBe(401);
    expect((await getDb().select({ n: count() }).from(sessions))[0]?.n).toBe(0);
  });

  it("extends a session that is close to expiry and re-sends the cookie", async () => {
    const { client } = await registerUser("renew@example.com");
    const soon = new Date(Date.now() + 2 * 86_400_000);
    await getDb().update(sessions).set({ expiresAt: soon });
    const res = await whoami(client);
    expect(res.status).toBe(200);
    expect(res.setCookies.some((c) => c.startsWith("sr_session="))).toBe(true);
    const [s] = await getDb().select().from(sessions);
    expect(s!.expiresAt.getTime()).toBeGreaterThan(soon.getTime() + 20 * 86_400_000);
  });
});
