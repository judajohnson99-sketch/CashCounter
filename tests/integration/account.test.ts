import { count, eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import { getDb } from "@/db/client";
import { passwordResetTokens, sessions, users } from "@/db/schema";
import { resetDb, STRONG_PASSWORD, TestClient, installMemoryMailer } from "../helpers";
import { loginUser, registerUser, whoami } from "./flows";
import * as r from "./routes";

const mailer = installMemoryMailer();
const NEW_PASSWORD = "a brand new passphrase 42";

beforeEach(async () => {
  await resetDb();
  mailer.clear();
});

describe("account routes require a session", () => {
  it("returns 401 for every account route without a session", async () => {
    const c = new TestClient();
    expect((await c.call(r.changeEmail, "PATCH", "/x", { body: { newEmail: "a@b.co", currentPassword: "x" } })).status).toBe(401);
    expect((await c.call(r.changePassword, "PATCH", "/x", { body: { currentPassword: "x", newPassword: NEW_PASSWORD } })).status).toBe(401);
    expect((await c.call(r.deleteAccount, "DELETE", "/x", { body: { currentPassword: "x", confirm: "DELETE" } })).status).toBe(401);
  });
});

describe("change email", () => {
  it("requires the current password", async () => {
    const { client } = await registerUser("me@example.com");
    const res = await client.call(r.changeEmail, "PATCH", "/x", { body: { newEmail: "new@example.com", currentPassword: "wrong password" } });
    expect(res.status).toBe(401);
    expect((await whoami(client)).body.user?.email).toBe("me@example.com");
  });

  it("refuses an email that is already taken", async () => {
    await registerUser("taken@example.com");
    const { client } = await registerUser("me@example.com");
    const res = await client.call(r.changeEmail, "PATCH", "/x", { body: { newEmail: "Taken@example.com", currentPassword: STRONG_PASSWORD } });
    expect(res.status).toBe(409);
  });

  it("changes the email, keeps this session, signs out other sessions and notifies the old address", async () => {
    const { client } = await registerUser("me@example.com");
    const other = await loginUser("me@example.com");
    const res = await client.call<{ user: { email: string } }>(r.changeEmail, "PATCH", "/x", {
      body: { newEmail: "New@Example.com", currentPassword: STRONG_PASSWORD },
    });
    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe("new@example.com");
    expect((await whoami(client)).body.user?.email).toBe("new@example.com");
    expect((await whoami(other)).status).toBe(401);
    expect(mailer.sent.map((m) => m.to)).toContain("me@example.com");
    await loginUser("new@example.com");
  });
});

describe("change password", () => {
  it("requires the current password", async () => {
    const { client } = await registerUser("me@example.com");
    const res = await client.call(r.changePassword, "PATCH", "/x", { body: { currentPassword: "wrong password", newPassword: NEW_PASSWORD } });
    expect(res.status).toBe(401);
  });

  it("revokes every existing session (including this one's old token) and issues a fresh one", async () => {
    const { client } = await registerUser("me@example.com");
    const other = await loginUser("me@example.com");
    const oldToken = client.jar.get("sr_session")!;

    const res = await client.call(r.changePassword, "PATCH", "/x", { body: { currentPassword: STRONG_PASSWORD, newPassword: NEW_PASSWORD } });
    expect(res.status).toBe(200);
    expect(client.jar.get("sr_session")).not.toBe(oldToken);
    expect((await whoami(client)).status).toBe(200);
    expect((await whoami(other)).status).toBe(401);

    const replay = new TestClient();
    replay.jar.set("sr_session", oldToken);
    expect((await whoami(replay)).status).toBe(401);
    expect((await getDb().select({ n: count() }).from(sessions))[0]?.n).toBe(1);

    expect((await new TestClient().call(r.login, "POST", "/x", { body: { email: "me@example.com", password: STRONG_PASSWORD } })).status).toBe(401);
    await loginUser("me@example.com", NEW_PASSWORD);
  });
});

describe("delete account", () => {
  it("requires the password and the DELETE confirmation", async () => {
    const { client } = await registerUser("me@example.com");
    expect((await client.call(r.deleteAccount, "DELETE", "/x", { body: { currentPassword: "wrong password", confirm: "DELETE" } })).status).toBe(401);
    expect((await client.call(r.deleteAccount, "DELETE", "/x", { body: { currentPassword: STRONG_PASSWORD, confirm: "yes" } })).status).toBe(400);
    expect((await getDb().select({ n: count() }).from(users))[0]?.n).toBe(1);
  });

  it("hard-deletes the user and cascades to sessions and reset tokens, leaving other users intact", async () => {
    const { user: keep } = await registerUser("keep@example.com");
    const { client, user } = await registerUser("me@example.com");
    await loginUser("me@example.com");
    await new TestClient().call(r.resetRequest, "POST", "/x", { body: { email: "me@example.com" } });

    const db = getDb();
    expect((await db.select({ n: count() }).from(sessions).where(eq(sessions.userId, user.id)))[0]?.n).toBe(2);
    expect((await db.select({ n: count() }).from(passwordResetTokens).where(eq(passwordResetTokens.userId, user.id)))[0]?.n).toBe(1);

    const res = await client.call(r.deleteAccount, "DELETE", "/api/v1/account", { body: { currentPassword: STRONG_PASSWORD, confirm: "DELETE" } });
    expect(res.status).toBe(200);
    expect(client.jar.has("sr_session")).toBe(false);

    expect(await db.query.users.findFirst({ where: eq(users.id, user.id) })).toBeUndefined();
    expect((await db.select({ n: count() }).from(sessions).where(eq(sessions.userId, user.id)))[0]?.n).toBe(0);
    expect((await db.select({ n: count() }).from(passwordResetTokens).where(eq(passwordResetTokens.userId, user.id)))[0]?.n).toBe(0);
    expect(await db.query.users.findFirst({ where: eq(users.id, keep.id) })).toBeDefined();
    expect((await db.select({ n: count() }).from(sessions).where(eq(sessions.userId, keep.id)))[0]?.n).toBe(1);

    expect((await new TestClient().call(r.login, "POST", "/x", { body: { email: "me@example.com", password: STRONG_PASSWORD } })).status).toBe(401);
  });
});
