#!/usr/bin/env tsx
/* 
 * Internal Link Audit v2 (Phase 1 + Phase 2)
 *
 * Cek semua MDX di `content/guides` dan lihat:
 * - phrase + variants dari INTERNAL_LINK_MAP yang muncul di body
 * - mappingnya ke slug mana
 *
 * Jalankan dengan:
 *   npx tsx scripts/audit-internal-links-v2.ts
 */

import fs from "fs";
import path from "path";
import matter from "gray-matter";
import { fileURLToPath } from "url";
import { INTERNAL_LINK_MAP } from "../lib/guides/internalLinkMap";

type MatchInfo = {
  anchor: string;
  targetSlug: string;
  type: "phrase" | "variant";
  count: number;
};

type GuideReport = {
  slug: string;
  filePath: string;
  matches: MatchInfo[];
};

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function getGuidesDir() {
  // Sesuaikan kalau folder konten beda
  return path.join(__dirname, "..", "content", "guides");
}

function getAllGuideFiles(dir: string): string[] {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files: string[] = [];

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...getAllGuideFiles(fullPath));
    } else if (entry.isFile() && entry.name.endsWith(".mdx")) {
      files.push(fullPath);
    }
  }

  return files;
}

function auditGuide(filePath: string): GuideReport {
  const raw = fs.readFileSync(filePath, "utf8");
  const { content } = matter(raw);

  const lower = content.toLowerCase();
  const slug = path.basename(filePath).replace(/\.mdx$/, "");

  const matches: MatchInfo[] = [];

  for (const entry of INTERNAL_LINK_MAP) {
    const phrase = entry.phrase.toLowerCase();
    const variants = (entry.variants || []).map((v) => v.toLowerCase());

    let phraseCount = 0;
    if (phrase && lower.includes(phrase)) {
      // hitung kasar jumlah kemunculan
      const regex = new RegExp(escapeRegExp(phrase), "g");
      phraseCount = (lower.match(regex) || []).length;
      if (phraseCount > 0) {
        matches.push({
          anchor: entry.phrase,
          targetSlug: entry.slug,
          type: "phrase",
          count: phraseCount,
        });
      }
    }

    for (const variant of variants) {
      if (!variant) continue;
      if (!lower.includes(variant)) continue;

      const regex = new RegExp(escapeRegExp(variant), "g");
      const cnt = (lower.match(regex) || []).length;
      if (cnt > 0) {
        matches.push({
          anchor: variant,
          targetSlug: entry.slug,
          type: "variant",
          count: cnt,
        });
      }
    }
  }

  return { slug, filePath, matches };
}

function escapeRegExp(str: string) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function main() {
  const guidesDir = getGuidesDir();

  if (!fs.existsSync(guidesDir)) {
    console.error("❌ Guides directory not found:", guidesDir);
    process.exit(1);
  }

  const files = getAllGuideFiles(guidesDir);

  console.log("🔍 Running Internal Link Audit v2 (soft + exact)...");
  console.log(`📚 Found ${files.length} MDX guides\n`);

  const reports: GuideReport[] = files.map(auditGuide);

  let totalOpportunities = 0;

  for (const report of reports) {
    if (report.matches.length === 0) continue;

    totalOpportunities += report.matches.length;

    console.log(
      `📄 Guide: ${report.slug}  (${path.relative(
        process.cwd(),
        report.filePath
      )})`
    );

    // Group by target slug biar lebih kebaca
    const byTarget = new Map<
      string,
      { anchors: MatchInfo[]; total: number }
    >();

    for (const m of report.matches) {
      const key = m.targetSlug;
      const existing = byTarget.get(key) || { anchors: [], total: 0 };
      existing.anchors.push(m);
      existing.total += m.count;
      byTarget.set(key, existing);
    }

    for (const [targetSlug, info] of byTarget) {
      console.log(`  → ${targetSlug}  (total hits: ${info.total})`);
      info.anchors.forEach((m) => {
        console.log(
          `      - "${m.anchor}" [${m.type}] × ${m.count}`
        );
      });
    }

    console.log();
  }

  if (totalOpportunities === 0) {
    console.log("⚠️  No internal link opportunities found based on current mapping.");
  } else {
    console.log(
      `✅ Audit complete. Total internal link opportunities: ${totalOpportunities}`
    );
  }
}

main();
