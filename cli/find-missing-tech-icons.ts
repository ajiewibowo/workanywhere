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
import { TECH_ICON_REGISTRY, TECH_ICON_ALIASES } from "@/lib/techIconRegistry";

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

type ResolvedIconInfo = {
  hasIcon: boolean;
  usedId?: string;
  iconPath?: string;
  reason?: string;
};

type ResolvedTech = {
  raw: string;
  label: string;
  suggestedId: string;
  hasIcon: boolean;
  iconPath?: string;
  count?: number;
  iconSource?: string;
  resolvedId?: string | null;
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

  // Helper function to resolve icon ID from registry or alias
  function resolveIconIdFromRegistryOrAlias(suggestedId: string): string | null {
    // 1) direct hit di registry
    if (TECH_ICON_REGISTRY[suggestedId]) return suggestedId;

    // 2) alias → canonical id
    if (TECH_ICON_ALIASES && TECH_ICON_ALIASES[suggestedId]) {
      const target = TECH_ICON_ALIASES[suggestedId];
      if (TECH_ICON_REGISTRY[target]) return target;
    }

    // 3) optional: normalisasi super simple (boleh di-improve nanti)
    // untuk sekarang skip dulu biar simple
    return null;
  }

  // Helper function to resolve icon for a slug (checks registry + file system)
  function resolveIconForSlug(suggestedId: string): ResolvedIconInfo {
    // ✅ 1) Coba lewat registry (canonical id)
    const canonicalId = resolveIconIdFromRegistryOrAlias(suggestedId);
    if (canonicalId) {
      const entry = TECH_ICON_REGISTRY[canonicalId];
      if (entry?.iconPath) {
        return {
          hasIcon: true,
          usedId: canonicalId,
          iconPath: entry.iconPath,
          reason: "registry",
        };
      }
    }

    // ✅ 2) Kalau registry nggak tau, cek langsung file system
    const svgFileName = `${suggestedId}.svg`;
    const svgAbsPath = path.join(process.cwd(), "public", "icons", "tech", svgFileName);

    if (fs.existsSync(svgAbsPath)) {
      return {
        hasIcon: true,
        usedId: suggestedId,
        iconPath: `/icons/tech/${svgFileName}`,
        reason: "fs",
      };
    }

    // ❌ 3) Kalau dua-duanya nggak ada → beneran missing
    return {
      hasIcon: false,
      reason: "missing",
    };
  }

  // Resolve each label and categorize
  const resolved: ResolvedTech[] = [];
  const missing: string[] = [];
  const withIcon: string[] = [];

  for (const raw of uniqueLabels) {
    // Generate suggested ID (same logic as resolveTechIcon)
    let suggestedId = raw.trim().toLowerCase();
    suggestedId = suggestedId.replace(/[^a-z0-9]+/g, "-");
    suggestedId = suggestedId.replace(/^-+|-+$/g, "");

    const resolvedInfo = resolveIconForSlug(suggestedId);
    const hasIcon = resolvedInfo.hasIcon;

    // Get label from registry if available, otherwise use raw
    const canonicalId = resolvedInfo.usedId || suggestedId;
    const registryEntry = TECH_ICON_REGISTRY[canonicalId];
    const label = registryEntry?.label || raw.trim();

    resolved.push({
      raw,
      label,
      suggestedId,
      hasIcon,
      iconPath: resolvedInfo.iconPath || undefined,
      count: counts[raw] || 0,
      iconSource: resolvedInfo.reason,
      resolvedId: resolvedInfo.usedId ?? null,
    });

    if (!hasIcon) {
      missing.push(raw);
    } else {
      withIcon.push(raw);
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

  const withIconCount = withIcon.length;
  const coveragePercent = ((withIconCount / uniqueLabels.length) * 100).toFixed(1);

  console.log(`✅ With icons:    ${withIconCount} (${coveragePercent}%)`);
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
      withIcon: withIconCount,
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
