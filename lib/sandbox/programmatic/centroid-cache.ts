import { createServerClient } from "@/lib/supabase/server";

/**
 * In-memory cache for centroids (per-request, not global)
 * Safe for edge runtime - cache is scoped to module execution context
 */
const centroidCache = new Map<string, { embedding: number[]; updated_at: string }>();

/**
 * Gets centroid embedding for a role slug
 * Checks memory cache first, then falls back to Supabase
 * Returns null if not found or on error
 */
export async function getCentroid(roleSlug: string): Promise<number[] | null> {
  try {
    // Check in-memory cache first
    const cached = centroidCache.get(roleSlug);
    if (cached?.embedding) {
      return cached.embedding;
    }

    // Fallback to Supabase
    const supabase = createServerClient();
    
    const { data, error } = await supabase
      .from("programmatic_role_centroids")
      .select("embedding, updated_at")
      .eq("role_slug", roleSlug)
      .single();

    if (error) {
      // Not found is expected for roles without centroids
      if (error.code === "PGRST116") {
        return null;
      }
      console.warn(`[getCentroid] Supabase error for role ${roleSlug}:`, error);
      return null;
    }

    if (!data || !data.embedding) {
      return null;
    }

    // Update in-memory cache
    centroidCache.set(roleSlug, {
      embedding: data.embedding,
      updated_at: data.updated_at || new Date().toISOString(),
    });

    return data.embedding;
  } catch (error) {
    console.warn(`[getCentroid] Error fetching centroid for role ${roleSlug}:`, error);
    return null;
  }
}

/**
 * Saves centroid embedding for a role slug to Supabase
 * Also updates in-memory cache
 * Silently fails on error (cache is optional)
 */
export async function saveCentroid(
  roleSlug: string,
  embedding: number[]
): Promise<void> {
  try {
    // Safety guard: skip if roleSlug is missing/null
    if (!roleSlug) {
      console.warn("[saveCentroid] Missing roleSlug, skipping save");
      return;
    }

    if (!embedding || embedding.length === 0) {
      console.warn("[saveCentroid] Empty embedding, skipping save");
      return;
    }

    const supabase = createServerClient();
    const now = new Date().toISOString();
    
    const { error } = await supabase
      .from("programmatic_role_centroids")
      .upsert({
        role_slug: roleSlug,
        embedding,
        updated_at: now,
      }, {
        onConflict: "role_slug",
      });

    if (error) {
      console.warn(`[saveCentroid] Supabase error saving centroid for role ${roleSlug}:`, error);
      // Don't throw - cache is optional
      return;
    }

    // Update in-memory cache
    centroidCache.set(roleSlug, {
      embedding,
      updated_at: now,
    });

    console.log(`[saveCentroid] Saved centroid for role ${roleSlug}`);
  } catch (error) {
    console.warn(`[saveCentroid] Error saving centroid for role ${roleSlug}:`, error);
    // Don't throw - cache is optional
  }
}

/**
 * Gets centroid metadata (including updated_at) for a role slug
 * Useful for admin pages to show status
 */
export async function getCentroidMetadata(roleSlug: string): Promise<{
  exists: boolean;
  updated_at?: string;
} | null> {
  try {
    // Check in-memory cache first
    const cached = centroidCache.get(roleSlug);
    if (cached) {
      return {
        exists: true,
        updated_at: cached.updated_at,
      };
    }

    // Fallback to Supabase
    const supabase = createServerClient();
    
    const { data, error } = await supabase
      .from("programmatic_role_centroids")
      .select("updated_at")
      .eq("role_slug", roleSlug)
      .single();

    if (error) {
      if (error.code === "PGRST116") {
        return { exists: false };
      }
      console.warn(`[getCentroidMetadata] Supabase error for role ${roleSlug}:`, error);
      return null;
    }

    if (!data) {
      return { exists: false };
    }

    return {
      exists: true,
      updated_at: data.updated_at || undefined,
    };
  } catch (error) {
    console.warn(`[getCentroidMetadata] Error fetching metadata for role ${roleSlug}:`, error);
    return null;
  }
}

