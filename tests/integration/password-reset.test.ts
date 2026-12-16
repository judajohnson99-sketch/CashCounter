import { count } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import { getDb } from "@/db/client";
import { passwordResetTokens, sessions } from "@/db/schema";
import { resetDb, STRONG_PASSWORD, TestClient, installMemoryMailer } from "../helpers";
import { loginUser, registerUser, whoami } from "./flows";
import * as r from "./routes";

const mailer = installMemoryMailer();
const NEW_PASSWORD = "a brand new passphrase 42";

beforeEach(async () => {
  await resetDb();
  mailer.clear();
});

function tokenFromMail(): string {
  const text = mailer.sent.at(-1)?.text ?? "";
  const m = text.match(/reset-password\?token=([A-Za-z0-9_\-%]+)/);
  if (!m?.[1]) throw new Error(`no token in mail: ${text}`);
  return decodeURIComponent(m[1]);
}

async function request(email: string, client = new TestClient()) {
  return client.call(r.resetRequest, "POST", "/api/v1/auth/password-reset/request", { body: { email } });
}

describe("password reset", () => {
  it("answers identically for unknown emails and sends no mail", async () => {
    await registerUser("known@example.com");
    const a = await request("known@example.com");
    const b = await request("unknown@example.com");
    expect(a.status).toBe(202);
    expect(b.status).toBe(202);
    expect(a.body).toEqual(b.body);
    expect(mailer.sent).toHaveLength(1);
    expect(mailer.sent[0]?.to).toBe("known@example.com");
    expect(mailer.sent[0]?.text).toContain("http://localhost:3000/reset-password?token=");
  });

  it("stores only a hash of the token", async () => {
    await registerUser("hash@example.com");
    await request("hash@example.com");
    const token = tokenFromMail();
    const [row] = await getDb().select().from(passwordResetTokens);
    expect(row?.id).not.toBe(token);
    expect(row?.id).toMatch(/^[0-9a-f]{64}$/);
  });

  it("sets the new password, signs out every session and is single-use", async () => {
    const { client: a } = await registerUser("reset@example.com");
    const b = await loginUser("reset@example.com");
    await request("reset@example.com");
    const token = tokenFromMail();

    const res = await new TestClient().call(r.resetConfirm, "POST", "/x", { body: { token, newPassword: NEW_PASSWORD } });
    expect(res.status).toBe(200);

    expect((await whoami(a)).status).toBe(401);
    expect((await whoami(b)).status).toBe(401);
    expect((await getDb().select({ n: count() }).from(sessions))[0]?.n).toBe(0);

    expect((await new TestClient().call(r.login, "POST", "/x", { body: { email: "reset@example.com", password: STRONG_PASSWORD } })).status).toBe(401);
    await loginUser("reset@example.com", NEW_PASSWORD);

    const again = await new TestClient().call<{ error: { code: string } }>(r.resetConfirm, "POST", "/x", {
      body: { token, newPassword: "yet another passphrase 7" },
    });
    expect(again.status).toBe(400);
    expect(again.body.error.code).toBe("invalid_token");
  });

  it("rejects an expired token", async () => {
    await registerUser("late@example.com");
    await request("late@example.com");
    const token = tokenFromMail();
    await getDb().update(passwordResetTokens).set({ expiresAt: new Date(Date.now() - 1000) });
    const res = await new TestClient().call(r.resetConfirm, "POST", "/x", { body: { token, newPassword: NEW_PASSWORD } });
    expect(res.status).toBe(400);
  });

  it("invalidates the previous link when a new one is requested", async () => {
    await registerUser("twice@example.com");
    await request("twice@example.com");
    const first = tokenFromMail();
    await request("twice@example.com");
    const second = tokenFromMail();
    expect(second).not.toBe(first);
    expect((await new TestClient().call(r.resetConfirm, "POST", "/x", { body: { token: first, newPassword: NEW_PASSWORD } })).status).toBe(400);
    expect((await new TestClient().call(r.resetConfirm, "POST", "/x", { body: { token: second, newPassword: NEW_PASSWORD } })).status).toBe(200);
  });

  it("validates the new password", async () => {
    await registerUser("weak@example.com");
    await request("weak@example.com");
    const res = await new TestClient().call(r.resetConfirm, "POST", "/x", { body: { token: tokenFromMail(), newPassword: "short" } });
    expect(res.status).toBe(400);
  });
});
