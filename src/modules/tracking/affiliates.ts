import { and, eq } from "drizzle-orm";
import type { Db } from "@/db/client";
import { affiliateInfo, auditLog, platforms } from "@/db/schema";
import type { SetAffiliateInput } from "./domain/affiliate";

/**
 * Sets the one active affiliate link for a platform (older ones are deactivated, not deleted) and
 * records the change in the audit log. Affiliate data never touches ordering, eligibility or verification.
 */
export async function setAffiliateLink(db: Db, input: SetAffiliateInput, editorLabel: string): Promise<{ id: string }> {
  return db.transaction(async (tx) => {
    const p = await tx.query.platforms.findFirst({ where: eq(platforms.slug, input.slug) });
    if (!p) throw new Error(`No platform with slug "${input.slug}"`);
    const previous = await tx
      .update(affiliateInfo)
      .set({ active: false, updatedAt: new Date() })
      .where(and(eq(affiliateInfo.platformId, p.id), eq(affiliateInfo.active, true)))
      .returning({ id: affiliateInfo.id, affiliateUrl: affiliateInfo.affiliateUrl });
    const [row] = await tx
      .insert(affiliateInfo)
      .values({
        platformId: p.id,
        affiliateUrl: input.affiliateUrl,
        termsUrl: input.termsUrl,
        partnerName: input.partnerName,
        disclosureLabel: input.disclosureLabel,
        active: true,
      })
      .returning({ id: affiliateInfo.id });
    await tx.insert(auditLog).values({
      entityType: "affiliate_info",
      entityId: p.id,
      field: "affiliate_url",
      previousValue: previous.map((x) => x.affiliateUrl),
      newValue: input.affiliateUrl,
      editorLabel,
    });
    return { id: row!.id };
  });
}

/** Deactivates every affiliate link for a platform. Returns how many were active. */
export async function disableAffiliateLinks(db: Db, slug: string, editorLabel: string): Promise<number> {
  return db.transaction(async (tx) => {
    const p = await tx.query.platforms.findFirst({ where: eq(platforms.slug, slug) });
    if (!p) throw new Error(`No platform with slug "${slug}"`);
    const off = await tx
      .update(affiliateInfo)
      .set({ active: false, updatedAt: new Date() })
      .where(and(eq(affiliateInfo.platformId, p.id), eq(affiliateInfo.active, true)))
      .returning({ affiliateUrl: affiliateInfo.affiliateUrl });
    if (off.length) {
      await tx.insert(auditLog).values({
        entityType: "affiliate_info",
        entityId: p.id,
        field: "active",
        previousValue: off.map((x) => x.affiliateUrl),
        newValue: false,
        editorLabel,
      });
    }
    return off.length;
  });
}
