import { z } from "zod";

/** Pure validation for our own affiliate links. Only https, no credentials in the URL. */
const httpsUrl = z
  .string()
  .trim()
  .max(2048)
  .refine((raw) => {
    try {
      const u = new URL(raw);
      return u.protocol === "https:" && !u.username && !u.password;
    } catch {
      return false;
    }
  }, "Must be an https URL without credentials");

export const setAffiliateInput = z.strictObject({
  slug: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Unknown platform slug"),
  affiliateUrl: httpsUrl,
  termsUrl: httpsUrl.nullable(),
  partnerName: z.string().trim().min(1).max(100).nullable(),
  /** The disclosure must say it is sponsored; it can be reworded but never removed. */
  disclosureLabel: z
    .string()
    .trim()
    .max(40)
    .refine((s) => /sponsored|affiliate|partner/i.test(s), "The label must disclose the link as sponsored")
    .default("Sponsored"),
});

export type SetAffiliateInput = z.infer<typeof setAffiliateInput>;
