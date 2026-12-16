import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { readSeedDirectory } from "@/modules/platforms/seed-loader";

/** Platform facts live only in seed data: no platform name or slug may appear in src/. */
const ROOT = path.resolve(import.meta.dirname, "../..");

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = path.join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

describe("no platform names in application code", async () => {
  const seeds = await readSeedDirectory(path.join(ROOT, "db/seed/platforms"));
  const terms = seeds.flatMap((p) => [p.name, p.slug]).filter((t) => t.length >= 4);
  const files = walk(path.join(ROOT, "src")).filter((f) => /\.(ts|tsx|js|mjs|css|json)$/.test(f));

  it("finds none", () => {
    const hits: string[] = [];
    for (const f of files) {
      const text = readFileSync(f, "utf8").toLowerCase();
      for (const t of terms) {
        const re = new RegExp(`\\b${t.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`);
        if (re.test(text)) hits.push(`${path.relative(ROOT, f)}: ${t}`);
      }
    }
    expect(hits).toEqual([]);
  });
});
