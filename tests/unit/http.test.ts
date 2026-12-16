import { afterEach, describe, expect, it } from "vitest";
import { AuthError } from "@/modules/auth/domain/errors";
import { parseCookies, sessionCookie, sessionCookieName } from "@/server/cookies";
import { clientIp, verifyCsrf } from "@/server/route";
import { hashPassword, verifyPassword } from "@/modules/auth/password";

const origin = "http://localhost:3000";
const req = (headers: Record<string, string>) => new Request(`${origin}/x`, { method: "POST", headers });

describe("cookies", () => {
  afterEach(() => {
    process.env.APP_URL = "http://localhost:3000";
  });
  it("parses cookie headers", () => {
    expect(parseCookies("a=1; b=x%20y; a=2")).toEqual({ a: "1", b: "x y" });
    expect(parseCookies(null)).toEqual({});
  });
  it("session cookie is HttpOnly, SameSite=Lax, path /", () => {
    const now = new Date();
    const c = sessionCookie("tok", new Date(now.getTime() + 60_000), now);
    expect(c).toContain("HttpOnly");
    expect(c).toContain("SameSite=Lax");
    expect(c).toContain("Path=/");
    expect(c).toContain("Max-Age=60");
    expect(c).not.toContain("Secure");
  });
  it("uses Secure and the __Host- prefix over https", () => {
    process.env.APP_URL = "https://app.example.com";
    expect(sessionCookieName()).toBe("__Host-sr_session");
    expect(sessionCookie("t", new Date(Date.now() + 1000), new Date())).toContain("Secure");
  });
});

describe("verifyCsrf", () => {
  const cookies = { sr_csrf: "token-123" };
  it("accepts matching header and cookie from the same origin", () => {
    expect(() => verifyCsrf(req({ origin, "x-csrf-token": "token-123" }), cookies, origin)).not.toThrow();
  });
  it("rejects a foreign origin even with a matching token", () => {
    expect(() => verifyCsrf(req({ origin: "https://evil.test", "x-csrf-token": "token-123" }), cookies, origin)).toThrow(AuthError);
  });
  it("rejects cross-site fetch metadata", () => {
    expect(() => verifyCsrf(req({ "sec-fetch-site": "cross-site", "x-csrf-token": "token-123" }), cookies, origin)).toThrow(AuthError);
  });
  it("rejects a missing or mismatched token", () => {
    expect(() => verifyCsrf(req({ origin }), cookies, origin)).toThrow(AuthError);
    expect(() => verifyCsrf(req({ origin, "x-csrf-token": "other" }), cookies, origin)).toThrow(AuthError);
    expect(() => verifyCsrf(req({ origin, "x-csrf-token": "token-123" }), {}, origin)).toThrow(AuthError);
  });
});

describe("clientIp", () => {
  it("ignores X-Forwarded-For unless the proxy is trusted", () => {
    const r = new Request(origin, { headers: { "x-forwarded-for": "1.2.3.4, 5.6.7.8" } });
    expect(clientIp(r, false)).toBe("direct");
    expect(clientIp(r, true)).toBe("1.2.3.4");
  });
});

describe("password hashing", () => {
  it("uses argon2id and verifies", async () => {
    const h = await hashPassword("a-long-enough-password");
    expect(h.startsWith("$argon2id$")).toBe(true);
    expect(h).toContain("m=19456,t=2,p=1");
    expect(await verifyPassword(h, "a-long-enough-password")).toBe(true);
    expect(await verifyPassword(h, "wrong")).toBe(false);
    expect(await verifyPassword("not-a-hash", "x")).toBe(false);
  });
});
