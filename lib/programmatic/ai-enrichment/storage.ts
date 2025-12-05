// lib/programmatic/ai-enrichment/storage.ts

import { createClient } from "@supabase/supabase-js";

// Optional TTL (disabled by default)
// Example: 1000 * 60 * 60 * 24 * 7 → 7 days
const TTL_MS = 0; // 0 = disabled, no expiration

// --------------------------------------------
// Supabase Admin Client (Server-Only)
// NOTES:
// - Gunakan SUPABASE_SERVICE_ROLE_KEY (bukan anon)
// - Pastikan konsisten dengan client admin lain di project
// --------------------------------------------
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { persistSession: false } }
);

export interface StoredEnrichment {
  slug: string;
  expert_insight: string | null;
  flags: Record<string, any> | null;
  context: Record<string, any> | null;
  last_generated_at: string | null;
}

// --------------------------------------------
// READ: Ambil enrichment dari database
// Return null jika belum ada
// --------------------------------------------
export async function getStoredEnrichment(
  slug: string
): Promise<StoredEnrichment | null> {
  try {
    const { data, error } = await supabase
      .from("programmatic_enrichment")
      .select("*")
      .eq("slug", slug)
      .maybeSingle();

    if (error) {
      console.warn(
        `[EnrichmentStorage] READ FAILED slug="${slug}":`,
        error.message
      );
      return null; // fail-open → LLM fallback
    }

    if (!data) {
      return null; // not found
    }

    // TTL CHECK
    if (TTL_MS > 0 && data.last_generated_at) {
      const ageMs = Date.now() - new Date(data.last_generated_at).getTime();
      if (ageMs > TTL_MS) {
        console.log(
          `[EnrichmentStorage] EXPIRED slug="${slug}" age=${Math.round(
            ageMs / 1000
          )}s`
        );
        return null;
      }
    }

    console.log(
      `[EnrichmentStorage] CACHE-HIT slug="${slug}" lastGenerated="${data.last_generated_at}"`
    );

    return {
      slug: data.slug,
      expert_insight: data.expert_insight,
      flags: data.flags,
      context: data.context,
      last_generated_at: data.last_generated_at,
    };
  } catch (err: any) {
    console.error(
      `[EnrichmentStorage] READ-UNEXPECTED slug="${slug}":`,
      err
    );
    return null;
  }
}

// --------------------------------------------
// WRITE: Simpan enrichment baru
// Jika row sudah ada, replace (UPSERT)
// --------------------------------------------
export async function saveEnrichment(payload: {
  slug: string;
  expert_insight: string;
  flags: Record<string, any>;
  context: Record<string, any>;
}) {
  try {
    const { error } = await supabase
      .from("programmatic_enrichment")
      .upsert({
        slug: payload.slug,
        expert_insight: payload.expert_insight,
        flags: payload.flags,
        context: payload.context,
        last_generated_at: new Date().toISOString(),
      });

    if (error) {
      console.error(
        `[EnrichmentStorage] SAVE FAILED slug="${payload.slug}":`,
        error.message
      );
      return false;
    }

    console.log(
      `[EnrichmentStorage] SAVED slug="${payload.slug}" at ${new Date().toISOString()}`
    );

    return true;
  } catch (err: any) {
    console.error(
      `[EnrichmentStorage] SAVE-UNEXPECTED slug="${payload.slug}":`,
      err
    );
    return false;
  }
}

