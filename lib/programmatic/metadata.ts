// lib/programmatic/metadata.ts

import type { Metadata } from "next";

/**
 * Source data untuk membangun metadata halaman programmatic (remote jobs / keyword pages).
 * Bisa diisi dari keywords.ts atau source of truth lain.
 */
export type KeywordMetadataSource = {
  slug: string; // e.g. "entry-level-remote-jobs"
  title: string; // e.g. "Entry-Level Remote Jobs"
  canonicalKeyword: string; // e.g. "entry-level remote jobs"
  oneLineIntro?: string;
  category?: string;
  problems?: string[]; // bullet problems dari dictionary
  lastUpdatedISO?: string; // ISO 8601, optional
};

/**
 * Utility: bersihin teks supaya aman untuk description.
 */
function cleanText(input: string): string {
  return input
    .replace(/\s+/g, " ")
    .replace(/\s+([.,;:!?])/g, "$1")
    .trim();
}

/**
 * Utility: truncate dengan ellipsis, aman untuk meta description.
 */
function truncate(input: string, maxLength: number): string {
  if (input.length <= maxLength) return input;
  return input.slice(0, maxLength - 1).trimEnd() + "…";
}

/**
 * Bangun freshness phrase sederhana.
 * Untuk sekarang kita pakai phrasing generik yang tetap relevan.
 */
function buildFreshnessPhrase(lastUpdatedISO?: string): string {
  // Bisa di-upgrade nanti jika mau hitung jarak tanggal beneran.
  if (!lastUpdatedISO) {
    return "Updated for 2025 remote hiring trends.";
  }

  // Kalau mau sedikit smarter:
  const year = new Date(lastUpdatedISO).getFullYear();
  if (!Number.isFinite(year)) {
    return "Updated for 2025 remote hiring trends.";
  }

  // Misal: "Last updated in 2025 for remote hiring trends."
  return `Last updated in ${year} for remote hiring trends.`;
}

/**
 * Build description 50–150 chars:
 * - Selalu mengandung canonicalKeyword minimal 1x
 * - Menggunakan intro / problems / category jika tersedia
 * - Menambahkan freshness phrase di akhir
 */
export function buildKeywordDescription(source: KeywordMetadataSource): string {
  const {
    canonicalKeyword,
    oneLineIntro,
    problems,
    category,
    lastUpdatedISO,
  } = source;

  const parts: string[] = [];

  // Base sentence memastikan canonicalKeyword muncul.
  parts.push(
    `Discover ${canonicalKeyword} and how to build a sustainable remote career.`
  );

  if (oneLineIntro) {
    parts.push(oneLineIntro);
  }

  if (category) {
    parts.push(`Part of our ${category} category for remote professionals.`);
  }

  if (problems && problems.length > 0) {
    // Ambil 1–2 masalah utama buat konteks.
    const topProblems = problems.slice(0, 2).join(" • ");
    parts.push(`We help you navigate: ${topProblems}.`);
  }

  const freshness = buildFreshnessPhrase(lastUpdatedISO);
  parts.push(freshness);

  const combined = cleanText(parts.join(" "));
  // Target: 140–155 chars, tapi boleh sampai 160 aman
  return truncate(combined, 155);
}

/**
 * Helper utama: bangun Metadata Next.js untuk keyword/role page.
 */
export function buildKeywordMetadata(
  source: KeywordMetadataSource
): Metadata {
  const { slug, title, canonicalKeyword } = source;

  const description = buildKeywordDescription(source);

  const urlPath = `/remote-jobs/${slug}`;

  return {
    title: `${title} | Remote Jobs & Career Guide`,
    description,
    alternates: {
      canonical: urlPath,
    },
    openGraph: {
      title: `${title} | WorkAnywhere.pro`,
      description,
      url: urlPath,
      type: "article",
    },
    // Bisa di-extend kalau kamu punya Twitter card global
    // twitter: {
    //   card: "summary_large_image",
    //   title: `${title} | WorkAnywhere.pro`,
    //   description,
    // },
  };
}

/**
 * Fallback metadata kalau source nggak lengkap.
 * Bisa dipakai kalau terjadi error di level lebih atas.
 */
export const fallbackKeywordMetadata: Metadata = {
  title: "Remote Jobs & AI-Powered Career Guide | WorkAnywhere.pro",
  description:
    "Explore curated remote jobs, salary insights, and AI-powered career guidance to build a sustainable remote career.",
};
