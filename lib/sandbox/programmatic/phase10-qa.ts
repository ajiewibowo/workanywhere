// lib/sandbox/programmatic/phase10-qa.ts

/**
 * QA helper untuk Phase 10:
 * - Pastikan semua keyword punya block yang cukup "tebal"
 * - Pastikan tidak ada section penting yang kosong
 *
 * Cara jalanin (contoh):
 *  pnpm tsx lib/sandbox/programmatic/phase10-qa.ts
 */

import { KEYWORDS } from "@/lib/programmatic/data/keywords"; // SESUAIKAN dengan export aslimu

type KeywordEntry = {
  slug: string;
  title: string;

  overview?: string;
  problems?: string[];
  getting_started?: string[];
  core_skills?: string[];
  typical_titles?: string[];
  ai_subqueries?: string[];

  faq_questions?: string[];
  faq_answers?: string[];

  brand_context?: string;
  lastUpdatedISO?: string;
};

function isNonEmptyText(value: unknown, minLength = 20): boolean {
  if (typeof value !== "string") return false;
  return value.trim().length >= minLength;
}

function hasMinItems<T>(value: unknown, min = 1): value is T[] {
  return Array.isArray(value) && value.filter((v) => String(v).trim().length > 0).length >= min;
}

function formatHeader(title: string) {
  console.log("");
  console.log("=".repeat(title.length + 4));
  console.log(`= ${title} =`);
  console.log("=".repeat(title.length + 4));
}

function runQaPhase10() {
  const entries = KEYWORDS as KeywordEntry[];

  const issues: { slug: string; title: string; errors: string[] }[] = [];

  for (const entry of entries) {
    const errors: string[] = [];

    // 1) Overview
    if (!isNonEmptyText(entry.overview, 40)) {
      errors.push("Overview kosong / terlalu pendek (< 40 chars).");
    }

    // 2) Problems block
    if (!hasMinItems<string>(entry.problems, 1)) {
      errors.push("Problems[] kosong / tidak ada.");
    }

    // 3) Getting Started
    if (!hasMinItems<string>(entry.getting_started, 2)) {
      errors.push("getting_started[] kurang dari 2 item.");
    }

    // 4) Core Skills
    if (!hasMinItems<string>(entry.core_skills, 3)) {
      errors.push("core_skills[] kurang dari 3 item.");
    }

    // 5) Typical Titles
    if (!hasMinItems<string>(entry.typical_titles, 2)) {
      errors.push("typical_titles[] kurang dari 2 item.");
    }

    // 6) Subquery Answers / ai_subqueries
    if (!hasMinItems<string>(entry.ai_subqueries, 2)) {
      errors.push("ai_subqueries[] kurang dari 2 item.");
    }

    // 7) FAQ Q&A pairing
    const hasFaqQ = hasMinItems<string>(entry.faq_questions, 1);
    const hasFaqA = hasMinItems<string>(entry.faq_answers, 1);
    if (!hasFaqQ || !hasFaqA) {
      errors.push("FAQ kosong: faq_questions[] atau faq_answers[] missing.");
    } else if (
      (entry.faq_questions?.length ?? 0) !== (entry.faq_answers?.length ?? 0)
    ) {
      errors.push(
        `FAQ tidak seimbang: faq_questions (${entry.faq_questions?.length}) != faq_answers (${entry.faq_answers?.length}).`
      );
    }

    // 8) Brand context
    if (!isNonEmptyText(entry.brand_context, 40)) {
      errors.push("brand_context kosong / terlalu pendek (< 40 chars).");
    }

    // 9) Freshness
    if (!isNonEmptyText(entry.lastUpdatedISO, 4)) {
      errors.push("lastUpdatedISO kosong / invalid (butuh ISO string).");
    }

    if (errors.length > 0) {
      issues.push({
        slug: entry.slug,
        title: entry.title,
        errors,
      });
    }
  }

  if (issues.length === 0) {
    formatHeader("Phase 10 QA Result");
    console.log("✅ Semua keyword entries lulus Phase 10 QA checks.");
    console.log("Tidak ada block wajib yang kosong atau terlalu lemah.");
    return;
  }

  formatHeader("Phase 10 QA Result");
  console.log(
    `⚠️ Ditemukan ${issues.length} keyword yang belum memenuhi standar Phase 10:`
  );
  console.log("");

  for (const issue of issues) {
    console.log(`• [${issue.slug}] ${issue.title}`);
    issue.errors.forEach((err) => {
      console.log(`   - ${err}`);
    });
    console.log("");
  }

  // Exit code 1 supaya di CI / terminal kelihatan sebagai "butuh perhatian"
  process.exitCode = 1;
}

runQaPhase10();
