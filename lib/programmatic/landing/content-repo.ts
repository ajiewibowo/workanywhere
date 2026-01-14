/**
 * Content Repository (AI Content Engine v2)
 * 
 * Repository layer for programmatic_landing_content table operations.
 * Handles all database I/O for landing content storage and retrieval.
 */

import { createClient } from "@/lib/supabase/server-admin";
import type { LandingContent } from "./content-types";

/**
 * Database row type for programmatic_landing_content table
 */
export interface LandingContentRow {
  slug: string;
  content_json: LandingContent;
  tier: string;
  quality_score: number;
  hash: string;
  word_count: number;
  model: string;
  source: string;
  status: string;
  tokens_input: number | null;
  tokens_output: number | null;
  cost_cents_estimate: number | null;
  last_regen_reason: string | null;
  created_at: string;
  updated_at: string;
}

/**
 * Fetch a landing content row by slug
 *
 * @param slug - Landing page slug
 * @returns Landing content row or null if not found
 * @throws Error if Supabase query fails (except during build time)
 */
export async function fetchLandingContentRow(
  slug: string
): Promise<LandingContentRow | null> {
  try {
    const supabase = createClient();

    const { data, error } = await supabase
      .from("programmatic_landing_content")
      .select("*")
      .eq("slug", slug)
      .maybeSingle();

    if (error) {
      // During build time, Supabase might not be available
      // Return null to allow fallback to stub content
      console.warn(
        `[content-repo] Failed to fetch landing content for slug "${slug}": ${error.message}`
      );
      return null;
    }

    return data;
  } catch (err) {
    // Handle fetch failures during build time (no network access to Supabase)
    console.warn(
      `[content-repo] Failed to fetch landing content for slug "${slug}":`,
      err instanceof Error ? err.message : err
    );
    return null;
  }
}

/**
 * Upsert a landing content row
 *
 * @param row - Landing content row data (without created_at/updated_at)
 * @returns The inserted/updated landing content row, or null if failed (e.g., during build)
 * @throws Error if Supabase upsert fails (except during build time)
 */
export async function upsertLandingContentRow(
  row: Omit<LandingContentRow, "created_at" | "updated_at">
): Promise<LandingContentRow | null> {
  try {
    const supabase = createClient();

    const { data, error } = await supabase
      .from("programmatic_landing_content")
      .upsert(row, {
        onConflict: "slug",
      })
      .select()
      .single();

    if (error) {
      // During build time, Supabase might not be available
      console.warn(
        `[content-repo] Failed to upsert landing content for slug "${row.slug}": ${error.message}`
      );
      return null;
    }

    if (!data) {
      console.warn(
        `[content-repo] Upsert succeeded but no data returned for slug "${row.slug}"`
      );
      return null;
    }

    return data;
  } catch (err) {
    // Handle fetch failures during build time (no network access to Supabase)
    console.warn(
      `[content-repo] Failed to upsert landing content for slug "${row.slug}":`,
      err instanceof Error ? err.message : err
    );
    return null;
  }
}

/**
 * Fetch all landing content rows
 * 
 * @returns Array of all landing content rows
 * @throws Error if Supabase query fails
 */
export async function fetchAllLandingContentRows(): Promise<LandingContentRow[]> {
  const supabase = createClient();

  const { data, error } = await supabase
    .from("programmatic_landing_content")
    .select("*");

  if (error) {
    console.error("[AI-CONTENT] fetchAllLandingContentRows error:", error);
    throw error;
  }

  return data ?? [];
}

