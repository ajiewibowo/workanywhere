#!/usr/bin/env tsx
/**
 * Import Greenhouse ATS companies into Supabase (ats_companies table)
 *
 * Usage:
 *   tsx cli/import-greenhouse-to-supabase.ts greenhouse_sources.json
 *
 * Env:
 *   SUPABASE_URL
 *   SUPABASE_SERVICE_ROLE_KEY
 */

import fs from "fs";
import path from "path";
import dotenv from "dotenv";

// prioritaskan .env.cli jika ada
dotenv.config({ path: ".env.cli" });

// fallback ke .env.local kalau tidak ada .env
if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
  dotenv.config({ path: ".env.local" });
}

// fallback terakhir ke .env
dotenv.config();

import { createClient } from "@supabase/supabase-js";

type GreenhouseSource = {
  company_name: string;
  company_url?: string | null;
  company_domain?: string | null;
  company_industry?: string | null;
  company_employee_count?: string | number | null;
  company_description?: string | null;
  total_jobs_count?: string | number | null;
  greenhouse_n_jobs?: string | number | null;
  slug?: string | null;
  ats?: string | null;
  board_url?: string | null;
  region?: string | null;
  greenhouse_confidence?: string | null;
  validated?: boolean;
};

const INPUT_FILE = process.argv[2] || "greenhouse_sources.json";

// --------------------------------------------------------
// Env & Supabase
// --------------------------------------------------------

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  console.error(
    "❌ Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in env (.env.local / .env)"
  );
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});

// --------------------------------------------------------
// Helpers
// --------------------------------------------------------

function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/https?:\/\//, "")
    .replace(/www\./, "")
    .replace(/\//g, " ")
    .replace(/\.[a-z]{2,10}$/, "") // remove TLD
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, "-");
}

function getDomainFromUrl(url?: string | null): string | null {
  if (!url) return null;
  try {
    const u = new URL(url);
    return u.hostname;
  } catch {
    return null;
  }
}

function toStringOrNull(v: any): string | null {
  if (v === null || v === undefined) return null;
  return String(v);
}

function chunk<T>(arr: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < arr.length; i += size) {
    chunks.push(arr.slice(i, i + size));
  }
  return chunks;
}

// --------------------------------------------------------
// Main
// --------------------------------------------------------

(async () => {
  console.log("📂 Input file:", INPUT_FILE);

  const fullPath = path.resolve(process.cwd(), INPUT_FILE);
  if (!fs.existsSync(fullPath)) {
    console.error("❌ File not found:", fullPath);
    process.exit(1);
  }

  const raw = fs.readFileSync(fullPath, "utf-8");
  let data: GreenhouseSource[];

  try {
    data = JSON.parse(raw);
  } catch (err) {
    console.error("❌ Failed to parse JSON:", err);
    process.exit(1);
  }

  console.log(`🔍 Loaded ${data.length} records from JSON`);

  // Filter hanya yang valid + punya board_url
  const filtered = data.filter(
    (row) => row.validated !== false && row.board_url
  );

  console.log(`✅ ${filtered.length} records with validated board_url\n`);

  if (filtered.length === 0) {
    console.log("Nothing to import. Exiting.");
    process.exit(0);
  }

  const nowIso = new Date().toISOString();

  // Map ke bentuk row untuk ats_companies
  const rows = filtered.map((row) => {
    const companyName = row.company_name?.trim();
    const companyUrl = row.company_url?.trim() || null;
    const companyDomain =
      row.company_domain?.trim() || getDomainFromUrl(companyUrl) || null;

    let slug =
      row.slug?.trim() ||
      (companyDomain ? slugify(companyDomain) : undefined) ||
      (companyName ? slugify(companyName) : "");

    if (!slug) {
      slug = slugify(companyName || Math.random().toString(36).slice(2));
    }

    const totalJobs =
      row.total_jobs_count ??
      row.greenhouse_n_jobs ??
      null;

    const greenhouseConfidence =
      row.greenhouse_confidence || "high";

    return {
      company_name: companyName,
      company_domain: companyDomain,
      company_url: companyUrl,
      company_industry: toStringOrNull(row.company_industry),
      company_employee_count: toStringOrNull(row.company_employee_count),
      company_description: toStringOrNull(row.company_description),
      slug,
      ats_type: "greenhouse",
      greenhouse_board_url: row.board_url,
      greenhouse_region: row.region || null,
      greenhouse_confidence: greenhouseConfidence,
      is_active: true,
      total_jobs_count: toStringOrNull(totalJobs),
      updated_at: nowIso,
      // created_at: biarkan default di DB kalau ada
    };
  });

  // 🔁 Slug de-dup: pastikan 1 slug = 1 company
  const slugSeen = new Map<string, string>(); // slug -> company_name
  const slugCollisionCounter = new Map<string, number>(); // baseSlug -> n

  for (const row of rows) {
    const baseSlug = row.slug;
    const name = row.company_name ?? "";

    const existingName = slugSeen.get(baseSlug);
    if (!existingName) {
      // pertama kali slug ini muncul
      slugSeen.set(baseSlug, name);
      continue;
    }

    if (existingName === name) {
      // sama company, biarin: ini cuma upsert ulang/upsert merge
      continue;
    }

    // beda company tapi slug sama → bikin slug unik dengan suffix
    const prevCount = slugCollisionCounter.get(baseSlug) ?? 1;
    const newCount = prevCount + 1;
    slugCollisionCounter.set(baseSlug, newCount);

    const newSlug = `${baseSlug}-${newCount}`;
    row.slug = newSlug;

    slugSeen.set(newSlug, name);
    console.log(
      `⚠️  Slug collision: "${baseSlug}" dipakai oleh "${existingName}" dan "${name}" → pakai slug baru "${newSlug}"`
    );
  }

  console.log(
    "🧩 Prepared",
    rows.length,
    "rows for ats_companies (after slug dedup)"
  );
  console.log("⚙️  Upserting in batches…\n");

  const batches = chunk(rows, 100);
  let successCount = 0;
  let failCount = 0;

  for (let i = 0; i < batches.length; i++) {
    const batch = batches[i];
    console.log(`→ Batch ${i + 1}/${batches.length} (${batch.length} rows)`);

    const { error } = await supabase
      .from("ats_companies")
      .upsert(batch, {
        onConflict: "slug", // disarankan slug punya UNIQUE constraint
      });

    if (error) {
      failCount += batch.length;
      console.error("  ❌ Error upserting batch:", error.message);
    } else {
      successCount += batch.length;
      console.log("  ✅ Upsert OK");
    }
  }

  console.log("\n🎉 Import done!");
  console.log("   ✅ Success rows:", successCount);
  console.log("   ⚠️ Failed rows:", failCount);
})();
