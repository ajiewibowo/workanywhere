/**
 * scripts/audit-internal-links.ts
 * ------------------------------------
 * Audit system untuk Internal Link Accelerator.
 *
 * Fitur:
 * - Scan semua MDX di /content/guides
 * - Cari keyword yang match INTERNAL_LINK_TARGETS
 * - Deteksi “opportunity” internal link sebelum plugin remark bekerja
 * - Output report JSON + summary ke console
 */

import fs from "fs";
import path from "path";
import matter from "gray-matter";
import { INTERNAL_LINK_TARGETS } from "../lib/guides/internalLinkConfig";

const GUIDES_DIR = path.join(process.cwd(), "content/guides");

interface AuditResult {
  file: string;
  slug: string;
  title: string;
  opportunities: Array<{
    phrase: string;
    occurrences: number;
    paragraphsMatched: number;
  }>;
}

function countOccurrences(text: string, phrase: string): number {
  const regex = new RegExp(phrase, "gi");
  const matches = text.match(regex);
  return matches ? matches.length : 0;
}

async function audit() {
  console.log("\n🔍 Running Internal Link Audit...\n");

  const files = fs.readdirSync(GUIDES_DIR).filter((f) => f.endsWith(".mdx"));
  const results: AuditResult[] = [];

  for (const file of files) {
    const fullPath = path.join(GUIDES_DIR, file);
    const raw = fs.readFileSync(fullPath, "utf8");

    const { content, data } = matter(raw);
    const slug = file.replace(".mdx", "");
    const title = data.title ?? "(no title)";

    const paragraphs = content
      .split("\n")
      .map((x) => x.trim())
      .filter((x) => x.length > 0 && !x.startsWith("#")); // skip heading

    const opportunities = [];

    for (const target of INTERNAL_LINK_TARGETS) {
      const phrase = target.phrase.toLowerCase();

      let occurrences = 0;
      let paragraphsMatched = 0;

      for (const p of paragraphs) {
        const count = countOccurrences(p, phrase);
        if (count > 0) {
          occurrences += count;
          paragraphsMatched += 1;
        }
      }

      if (occurrences > 0) {
        opportunities.push({
          phrase: target.phrase,
          occurrences,
          paragraphsMatched,
        });
      }
    }

    results.push({
      file,
      slug,
      title,
      opportunities,
    });
  }

  // Save JSON output
  const outPath = path.join(
    process.cwd(),
    "scripts/audit-internal-links-report.json"
  );
  fs.writeFileSync(outPath, JSON.stringify(results, null, 2));

  // Summary Output
  console.log("📄 Guide Summary:\n");

  let totalWithOpportunities = 0;

  for (const r of results) {
    if (r.opportunities.length > 0) {
      totalWithOpportunities++;
      console.log(
        `✔ ${r.slug} → ${r.opportunities.length} internal-link opportunities`
      );
    } else {
      console.log(`✖ ${r.slug} → no opportunities found`);
    }
  }

  console.log("\n=======================================");
  console.log(`Total guides: ${results.length}`);
  console.log(
    `Guides with internal-link opportunities: ${totalWithOpportunities}`
  );
  console.log(
    `Guides with ZERO opportunities: ${
      results.length - totalWithOpportunities
    }`
  );
  console.log("=======================================\n");

  console.log(
    `📁 Full JSON report saved to: scripts/audit-internal-links-report.json\n`
  );
}

audit();
