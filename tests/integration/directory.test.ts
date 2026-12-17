import path from "node:path";
import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import { getDb } from "@/db/client";
import { affiliateInfo, auditLog, platforms, rewardClaims, rewardRules } from "@/db/schema";
import { disableAffiliateLinks, setAffiliateLink } from "@/modules/tracking/affiliates";
import type { PlatformDetailResponse, PlatformListResponse } from "@/contracts/v1";
import { loadSeedDirectory } from "@/modules/platforms/seed-loader";
import { installMemoryMailer, resetDb, TestClient } from "../helpers";
import { registerUser } from "./flows";
import * as r from "./routes";

installMemoryMailer();
const FIXTURES = path.resolve(import.meta.dirname, "../fixtures/seed");
const SLUG = "example-sweeps";

async function ruleIds() {
  const db = getDb();
  const p = await db.query.platforms.findFirst({ where: eq(platforms.slug, SLUG) });
  const rules = await db.select().from(rewardRules).where(eq(rewardRules.platformId, p!.id));
  return {
    platformId: p!.id,
    daily: rules.find((x) => x.rewardType === "DAILY_BONUS")!.id,
    mailIn: rules.find((x) => x.rewardType === "MAIL_IN_REQUEST")!.id,
  };
}

beforeEach(async () => {
  await resetDb();
  await loadSeedDirectory(getDb(), FIXTURES);
});

describe("public directory", () => {
  it("lists platforms for signed-out visitors without personal data", async () => {
    const res = await new TestClient().call<PlatformListResponse>(r.listPlatforms, "GET", "/api/v1/platforms");
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("no-store");
    const p = res.body.platforms.find((x) => x.slug === SLUG)!;
    expect(p.eligibility).toBeNull();
    expect(p.sponsored).toBeNull();
    expect(p.monogram).toBe("ES");
    expect(p.dailyRewards).toHaveLength(1);
    expect(p.dailyRewards[0]!.availability).toBeNull();
  });

  it("evaluates eligibility for ?state=, with no rule meaning Not confirmed", async () => {
    const c = new TestClient();
    const id = await c.call<PlatformListResponse>(r.listPlatforms, "GET", "/api/v1/platforms?state=id");
    expect(id.body.jurisdictionCode).toBe("ID");
    expect(id.body.platforms[0]!.eligibility?.overall).toBe("RESTRICTED");
    const tx = await c.call<PlatformListResponse>(r.listPlatforms, "GET", "/api/v1/platforms?state=TX");
    expect(tx.body.platforms[0]!.eligibility).toMatchObject({ overall: "UNKNOWN", label: "Not confirmed" });
    expect((await c.call(r.listPlatforms, "GET", "/api/v1/platforms?state=TEXAS")).status).toBe(400);
  });

  it("returns a detail page with sources, and 404 for unknown or malformed slugs", async () => {
    const c = new TestClient();
    const res = await c.call<PlatformDetailResponse>(r.getPlatform, "GET", `/api/v1/platforms/${SLUG}?state=WA`);
    expect(res.status).toBe(200);
    expect(res.body.platform.rewards.length).toBeGreaterThan(0);
    expect(res.body.platform.eligibilityChecks.find((x) => x.checkType === "SWEEPSTAKES")?.status).toBe("RESTRICTED");
    expect(res.body.platform.balances).toEqual([]);
    expect((await c.call(r.getPlatform, "GET", "/api/v1/platforms/nope")).status).toBe(404);
    expect((await c.call(r.getPlatform, "GET", "/api/v1/platforms/..%2Fetc")).status).toBe(404);
  });
});

describe("sponsored links", () => {
  it("shows an active https affiliate link labelled sponsored and drops unsafe ones", async () => {
    const { platformId } = await ruleIds();
    const db = getDb();
    await db.insert(affiliateInfo).values({ platformId, affiliateUrl: "javascript:alert(1)" });
    const c = new TestClient();
    let res = await c.call<PlatformListResponse>(r.listPlatforms, "GET", "/api/v1/platforms");
    expect(res.body.platforms[0]!.sponsored).toBeNull();

    await db.insert(affiliateInfo).values({ platformId, affiliateUrl: "https://partner.example.test/ref?id=1", partnerName: "Partner" });
    res = await c.call<PlatformListResponse>(r.listPlatforms, "GET", "/api/v1/platforms");
    const p = res.body.platforms[0]!;
    expect(p.sponsored).toEqual({ url: "https://partner.example.test/ref?id=1", label: "Sponsored", partnerName: "Partner", termsUrl: null });
    expect(p.officialUrl).toBe("https://example-sweeps.example.test/");
  });
});

describe("affiliate admin", () => {
  it("keeps one active link per platform, audits changes and can disable", async () => {
    const db = getDb();
    const input = { slug: SLUG, termsUrl: null, partnerName: null, disclosureLabel: "Sponsored" };
    await setAffiliateLink(db, { ...input, affiliateUrl: "https://partner.example.test/a" }, "test");
    await setAffiliateLink(db, { ...input, affiliateUrl: "https://partner.example.test/b" }, "test");
    const rows = await db.select().from(affiliateInfo);
    expect(rows.filter((x) => x.active).map((x) => x.affiliateUrl)).toEqual(["https://partner.example.test/b"]);
    const list = await new TestClient().call<PlatformListResponse>(r.listPlatforms, "GET", "/api/v1/platforms");
    expect(list.body.platforms[0]!.sponsored?.url).toBe("https://partner.example.test/b");

    expect(await disableAffiliateLinks(db, SLUG, "test")).toBe(1);
    const after = await new TestClient().call<PlatformListResponse>(r.listPlatforms, "GET", "/api/v1/platforms");
    expect(after.body.platforms[0]!.sponsored).toBeNull();
    expect((await db.select().from(auditLog).where(eq(auditLog.entityType, "affiliate_info"))).length).toBe(3);
    await expect(setAffiliateLink(db, { ...input, slug: "missing", affiliateUrl: "https://x.example" }, "test")).rejects.toThrow(/No platform/);
  });
});

describe("profile", () => {
  it("requires a session, CSRF, a real state and a valid zone", async () => {
    expect((await new TestClient().call(r.getProfile, "GET", "/x")).status).toBe(401);
    const { client } = await registerUser("me@example.com");
    expect((await client.call(r.getProfile, "GET", "/x")).body).toEqual({ profile: { homeState: null, timeZone: null } });
    const bad = await client.call(r.updateProfile, "PATCH", "/x", { body: { homeState: "ZZ", timeZone: null } });
    expect(bad.status).toBe(400);
    expect((await client.call(r.updateProfile, "PATCH", "/x", { body: { homeState: "WA", timeZone: "Nowhere/Land" } })).status).toBe(400);
    expect((await client.call(r.updateProfile, "PATCH", "/x", { body: { homeState: "WA", timeZone: null }, noCsrf: true })).status).toBe(403);
    const ok = await client.call(r.updateProfile, "PATCH", "/x", { body: { homeState: "wa", timeZone: "America/Los_Angeles" } });
    expect(ok.status).toBe(200);
    expect(ok.body).toEqual({ profile: { homeState: "WA", timeZone: "America/Los_Angeles" } });

    const list = await client.call<PlatformListResponse>(r.listPlatforms, "GET", "/api/v1/platforms");
    expect(list.body.jurisdictionCode).toBe("WA");
    expect(list.body.platforms[0]!.dailyRewards[0]!.availability?.state).toBe("AVAILABLE_NOW");
  });
});

describe("collected marks", () => {
  it("records, de-duplicates, shows and undoes the user's own marks", async () => {
    const ids = await ruleIds();
    const { client } = await registerUser("me@example.com");
    const res = await client.call<{ claim: { id: string } }>(r.recordClaim, "POST", "/x", { body: { rewardRuleId: ids.daily } });
    expect(res.status).toBe(201);
    expect((await client.call(r.recordClaim, "POST", "/x", { body: { rewardRuleId: ids.daily } })).status).toBe(409);
    expect((await client.call(r.recordClaim, "POST", "/x", { body: { rewardRuleId: ids.mailIn } })).status).toBe(404);
    expect((await client.call(r.recordClaim, "POST", "/x", { body: { rewardRuleId: "not-a-uuid" } })).status).toBe(400);

    const list = await client.call<PlatformListResponse>(r.listPlatforms, "GET", "/api/v1/platforms");
    const daily = list.body.platforms[0]!.dailyRewards[0]!;
    expect(daily.lastClaimId).toBe(res.body.claim.id);
    expect(daily.availability?.state).toBe("UPCOMING");

    const { client: other } = await registerUser("other@example.com");
    const otherList = await other.call<PlatformListResponse>(r.listPlatforms, "GET", "/api/v1/platforms");
    expect(otherList.body.platforms[0]!.dailyRewards[0]!.lastClaimId).toBeNull();
    expect((await other.call(r.deleteClaim, "DELETE", `/api/v1/me/claims/${res.body.claim.id}`)).status).toBe(404);
    expect((await client.call(r.deleteClaim, "DELETE", "/api/v1/me/claims/not-a-uuid")).status).toBe(404);
    expect((await client.call(r.deleteClaim, "DELETE", `/api/v1/me/claims/${res.body.claim.id}`)).status).toBe(200);
    expect(await getDb().select().from(rewardClaims)).toHaveLength(0);
  });
});

describe("balances recorded by you", () => {
  it("stores decimal strings, keeps them private and labels them", async () => {
    const { platformId } = await ruleIds();
    const { client } = await registerUser("me@example.com");
    expect((await client.call(r.recordBalance, "POST", "/x", { body: { platformId, currencyCode: "SC", amount: 12.5 } })).status).toBe(400);
    expect((await client.call(r.recordBalance, "POST", "/x", { body: { platformId, currencyCode: "SC", amount: "-1" } })).status).toBe(400);
    const ok = await client.call<{ balance: { amount: string; label: string } }>(r.recordBalance, "POST", "/x", {
      body: { platformId, currencyCode: "sc", amount: "12.5" },
    });
    expect(ok.status).toBe(201);
    expect(ok.body.balance).toMatchObject({ amount: "12.5000", label: "Recorded by you" });
    await client.call(r.recordBalance, "POST", "/x", { body: { platformId, currencyCode: "SC", amount: "20" } });

    const mine = await client.call<{ balances: { amount: string }[] }>(r.listBalances, "GET", "/x");
    expect(mine.body.balances.map((b) => b.amount)).toEqual(["20.0000"]);
    const detail = await client.call<PlatformDetailResponse>(r.getPlatform, "GET", `/api/v1/platforms/${SLUG}`);
    expect(detail.body.platform.balances).toHaveLength(1);

    const { client: other } = await registerUser("other@example.com");
    expect((await other.call<{ balances: unknown[] }>(r.listBalances, "GET", "/x")).body.balances).toEqual([]);
    expect((await new TestClient().call(r.recordBalance, "POST", "/x", { body: { platformId, currencyCode: "SC", amount: "1" } })).status).toBe(401);
  });
});
