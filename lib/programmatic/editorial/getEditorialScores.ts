// lib/programmatic/editorial/getEditorialScores.ts

/**
 * Phase 25 — Editorial Intelligence v1
 * STEP 1 — Data Access Layer
 *
 * Tujuan:
 * - Fetch data dari tabel editorial_queue
 * - Output format clean & predictable untuk dashboard
 * - Read-only, server-side only
 */

import { createServerClient } from "@/lib/supabase/server";

export type EditorialScoreRecord = {
  slug: string;
  updated_at: string;

  // Evaluator scores
  clarity_score: number;
  structure_score: number;
  factual_depth_score: number;
  seo_score: number;
  alignment_score: number;
  overall_score: number;

  flags: string[];
  reasons: string[];

  draft: string | null;
};

/**
 * Ambil seluruh editorial_queue (atau 100 terbaru)
 * Output: array of EditorialScoreRecord
 */
export async function getEditorialScores(limit = 100): Promise<EditorialScoreRecord[]> {
  const supabase = createServerClient();

  const { data, error } = await supabase
    .from("editorial_queue")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) {
    console.warn("[EditorialScores] Supabase error:", error);
    return [];
  }

  return (data ?? []).map((row: any) => {
    const evalData = row.evaluation ?? {};

    return {
      slug: row.slug,
      updated_at: row.created_at, // pakai created_at sebagai "updated_at"

      clarity_score: evalData.clarity_score ?? 0,
      structure_score: evalData.structure_score ?? 0,
      factual_depth_score: evalData.factual_depth_score ?? 0,
      seo_score: evalData.seo_score ?? 0,
      alignment_score: evalData.alignment_score ?? 0,
      overall_score: evalData.overall_score ?? 0,

      flags: evalData.flags ?? [],
      reasons: row.reasons ?? [],

      draft: row.draft ?? null,
    } as EditorialScoreRecord;
  });
}

