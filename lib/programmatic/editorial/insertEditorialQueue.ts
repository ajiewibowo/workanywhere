// lib/programmatic/editorial/insertEditorialQueue.ts
// Safe DB wrapper for editorial queue insertion

import { createClient } from "@supabase/supabase-js";

export async function insertEditorialQueue(data: {
  slug: string;
  draft?: string;
  evaluation?: any;
  policy?: any;
  safety?: any;
  reasons?: string[];
  decision?: string;
  decisionReason?: string;
  metadata?: Record<string, any>;
}) {
  // Check for Supabase env vars (support both NEXT_PUBLIC_SUPABASE_URL and SUPABASE_URL)
  const supabaseUrl =
    process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  const hasEnv = supabaseUrl && serviceRoleKey;

  // ============================================
  // SAFE MODE (LOCAL DEV WITHOUT SUPABASE ENV)
  // ============================================
  if (!hasEnv) {
    console.warn("⚠ [SAFE-DB] No Supabase env found. Skipping DB insert.");

    // Simulate Supabase response structure
    return {
      ok: true,
      skipped: true,
      mock: true,
      data,
    };
  }

  // ============================================
  // PRODUCTION / DEV WITH ENV
  // ============================================
  const supabase = createClient(supabaseUrl!, serviceRoleKey!, {
    auth: { persistSession: false },
  });

  // Map data to current schema structure
  // Current schema: slug, before_content, after_content, score, reasons, safety_ok
  const insertData: Record<string, any> = {
    slug: data.slug,
    before_content: data.metadata?.sourceContent || null,
    after_content: data.draft || null,
    reasons: data.reasons || [],
    safety_ok:
      data.safety?.ok !== undefined
        ? data.safety.ok
        : data.safety?.status !== "fail",
  };

  // Map score from safety or evaluation
  if (data.safety?.score !== undefined) {
    insertData.score = data.safety.score;
  } else if (data.evaluation?.overall_score !== undefined) {
    insertData.score = Math.round(data.evaluation.overall_score);
  }

  // Store additional data in metadata if needed (for future schema expansion)
  // For now, we'll keep the current schema structure

  const { error } = await supabase
    .from("editorial_queue")
    .insert(insertData);

  if (error) {
    console.error("❌ Failed inserting editorial data:", error);
    throw error;
  }

  return { ok: true };
}

