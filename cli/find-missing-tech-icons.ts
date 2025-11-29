#!/usr/bin/env tsx
/**
 * Find Missing Tech Icons CLI
 *
 * Scans all tech stack labels from Supabase and identifies which ones
 * don't have SVG icons in the registry.
 *
 * Usage:
 *   npm run icons:missing
 *
 * Output:
 *   - Console log of missing tech icons (sorted alphabetically)
 *   - JSON report saved to tmp/missing-tech-icons.json
 */

import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

import fs from "node:fs";
import path from "node:path";
import { createClient } from "@/lib/supabase/server-admin";
import { resolveTechIcon } from "@/lib/techIconRegistry";

type TechStackRow = {
  primary_tech: string[] | null;
  frontend: string[] | null;
  backend: string[] | null;
  database: string[] | null;
  infra: string[] | null;
  devops: string[] | null;
  data_ml: string[] | null;
  tools: string[] | null;
};

type ResolvedTech = {
  raw: string;
  label: string;
  suggestedId: string;
  hasIcon: boolean;
  iconPath?: string;
  count?: number;
};

async function main() {
  console.log("🔍 Scanning company_tech_stack table for all tech labels...\n");

  const supabase = createClient();

  // Fetch all tech stack rows
  const { data, error } = await supabase
    .from("company_tech_stack")
    .select("primary_tech, frontend, backend, database, infra, devops, data_ml, tools");

  if (error) {
    console.error("❌ Supabase error:", error.message);
    process.exit(1);
  }

  if (!data || data.length === 0) {
    console.log("⚠️  No tech stack data found in database.");
    process.exit(0);
  }

  // Collect all unique tech labels from all columns + count frequency
  const allLabels = new Set<string>();
  const counts: Record<string, number> = {};

  for (const row of data as TechStackRow[]) {
    const fields = [
      row.primary_tech,
      row.frontend,
      row.backend,
      row.database,
      row.infra,
      row.devops,
      row.data_ml,
      row.tools,
    ];

    for (const field of fields) {
      if (Array.isArray(field)) {
        for (const label of field) {
          if (label && typeof label === "string") {
            const trimmed = label.trim();
            if (trimmed.length > 0) {
              allLabels.add(trimmed);
              counts[trimmed] = (counts[trimmed] || 0) + 1;
            }
          }
        }
      }
    }
  }

  const uniqueLabels = Array.from(allLabels).sort((a, b) =>
    a.toLowerCase().localeCompare(b.toLowerCase())
  );

  console.log(`📊 Found ${uniqueLabels.length} unique tech labels\n`);

  // Resolve each label and categorize
  const resolved: ResolvedTech[] = [];
  const missing: string[] = [];

  for (const raw of uniqueLabels) {
    const icon = resolveTechIcon(raw);

    // Generate suggested ID (same logic as resolveTechIcon)
    let suggestedId = raw.trim().toLowerCase();
    suggestedId = suggestedId.replace(/[^a-z0-9]+/g, "-");
    suggestedId = suggestedId.replace(/^-+|-+$/g, "");

    const hasIcon = icon.iconPath !== undefined && icon.iconPath !== "";

    resolved.push({
      raw,
      label: icon.label,
      suggestedId,
      hasIcon,
      iconPath: icon.iconPath || undefined,
      count: counts[raw] || 0,
    });

    if (!hasIcon) {
      missing.push(raw);
    }
  }

  // Create frequency-sorted array of missing tech
  const missingByFrequency = resolved
    .filter((item) => !item.hasIcon)
    .sort((a, b) => (b.count || 0) - (a.count || 0));

  // Print results
  console.log("==========================================");
  console.log(" 🎨 Tech Stack Icon Coverage Report");
  console.log("==========================================\n");

  const withIcon = uniqueLabels.length - missing.length;
  const coveragePercent = ((withIcon / uniqueLabels.length) * 100).toFixed(1);

  console.log(`✅ With icons:    ${withIcon} (${coveragePercent}%)`);
  console.log(`❌ Missing icons: ${missing.length}\n`);

  if (missing.length === 0) {
    console.log("🎉 All tech labels have icons!\n");
  } else {
    console.log("📋 Missing tech icons (sorted alphabetically):\n");
    for (const label of missing) {
      const found = resolved.find((r) => r.raw === label);
      console.log(`  - ${label}${found?.suggestedId !== label.toLowerCase() ? ` → ${found?.suggestedId}` : ""}`);
    }
    console.log();

    // Print Top 50 missing by frequency
    console.log("🔥 Top 50 missing tech by frequency:\n");
    const topMissing = missingByFrequency.slice(0, 50);
    topMissing.forEach((item, idx) => {
      console.log(
        String(idx + 1).padStart(2, " "),
        "-",
        item.raw,
        "→",
        item.suggestedId,
        "(used",
        item.count,
        "times)"
      );
    });
    console.log();
  }

  // Save JSON report
  const outDir = path.join(process.cwd(), "tmp");
  if (!fs.existsSync(outDir)) {
    fs.mkdirSync(outDir, { recursive: true });
  }

  const report = {
    generatedAt: new Date().toISOString(),
    summary: {
      totalLabels: uniqueLabels.length,
      withIcon,
      missingIcon: missing.length,
      coveragePercent: parseFloat(coveragePercent),
    },
    missing: missing.map((raw) => {
      const found = resolved.find((r) => r.raw === raw);
      return {
        raw,
        suggestedId: found?.suggestedId ?? raw.toLowerCase(),
        label: found?.label ?? raw,
        count: counts[raw] || 0,
      };
    }),
    missingByFrequency: missingByFrequency.map((item) => ({
      raw: item.raw,
      suggestedId: item.suggestedId,
      label: item.label,
      count: item.count || 0,
    })),
    allResolved: resolved,
  };

  const outPath = path.join(outDir, "missing-tech-icons.json");
  fs.writeFileSync(outPath, JSON.stringify(report, null, 2), "utf8");

  console.log(`💾 JSON report saved to: ${outPath}\n`);
  console.log("📝 Next steps:");
  console.log("   1. Create SVG files in /public/icons/tech/ with suggested IDs");
  console.log("   2. Add entries to TECH_ICON_REGISTRY in lib/techIconRegistry.ts");
  console.log("   3. Run this script again to verify\n");
}

main().catch((err) => {
  console.error("❌ Unhandled error:", err);
  process.exit(1);
});
