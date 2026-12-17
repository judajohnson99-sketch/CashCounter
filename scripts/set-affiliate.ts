/**
 * Set or remove the sponsored (affiliate) link shown for a platform.
 *
 *   npm run affiliate:set -- --slug some-platform --url https://partner.example/ref?id=123 \
 *     [--terms https://partner.example/terms] [--partner "Network name"] [--label Sponsored]
 *   npm run affiliate:set -- --slug some-platform --disable
 *
 * Links are always shown labelled as sponsored, separately from the official-site button.
 */
import "dotenv/config";
import { parseArgs } from "node:util";
import { createDb } from "../src/db/client";
import { disableAffiliateLinks, setAffiliateLink } from "../src/modules/tracking/affiliates";
import { setAffiliateInput } from "../src/modules/tracking/domain/affiliate";

const { values } = parseArgs({
  options: {
    slug: { type: "string" },
    url: { type: "string" },
    terms: { type: "string" },
    partner: { type: "string" },
    label: { type: "string" },
    disable: { type: "boolean", default: false },
  },
});

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is not set");
  process.exit(1);
}
if (!values.slug) {
  console.error("Usage: npm run affiliate:set -- --slug <slug> (--url <https url> | --disable)");
  process.exit(1);
}

const { db, close } = createDb(url, { max: 1 });
try {
  if (values.disable) {
    const n = await disableAffiliateLinks(db, values.slug, "cli:affiliate:set");
    console.log(`Disabled ${n} affiliate link(s) for ${values.slug}`);
  } else {
    const parsed = setAffiliateInput.safeParse({
      slug: values.slug,
      affiliateUrl: values.url ?? "",
      termsUrl: values.terms ?? null,
      partnerName: values.partner ?? null,
      disclosureLabel: values.label,
    });
    if (!parsed.success) {
      for (const issue of parsed.error.issues) console.error(`${issue.path.join(".")}: ${issue.message}`);
      process.exitCode = 1;
    } else {
      const res = await setAffiliateLink(db, parsed.data, "cli:affiliate:set");
      console.log(`Set affiliate link for ${values.slug} (${res.id})`);
    }
  }
} catch (err) {
  console.error((err as Error).message);
  process.exitCode = 1;
} finally {
  await close();
}
