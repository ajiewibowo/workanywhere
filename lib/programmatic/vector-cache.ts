import { createServerClient } from "@/lib/supabase/server";

/**
 * Gets cached embedding vector for a job from Supabase
 * Returns null if not found or on error
 */
export async function getCachedEmbedding(jobId: string): Promise<number[] | null> {
  try {
    const supabase = createServerClient();
    
    const { data, error } = await supabase
      .from("programmatic_job_embeddings")
      .select("embedding")
      .eq("job_id", jobId)
      .single();

    if (error) {
      // Not found is expected for new jobs, don't log as error
      if (error.code === "PGRST116") {
        return null;
      }
      console.warn(`[getCachedEmbedding] Supabase error for job ${jobId}:`, error);
      return null;
    }

    if (!data || !data.embedding) {
      return null;
    }

    console.log(`[getCachedEmbedding] found for job ${jobId}`);
    return data.embedding;
  } catch (error) {
    console.warn(`[getCachedEmbedding] Error fetching embedding for job ${jobId}:`, error);
    return null;
  }
}

/**
 * Saves embedding vector for a job to Supabase
 * Silently fails on error (cache is optional)
 */
export async function saveEmbedding(jobId: string, embedding: number[]): Promise<void> {
  try {
    // Safety guard: skip if jobId is missing/null
    if (!jobId) {
      console.warn("[saveEmbedding] Missing jobId, skipping cache");
      return;
    }

    const supabase = createServerClient();
    
    const { error } = await supabase
      .from("programmatic_job_embeddings")
      .upsert({
        job_id: jobId,
        embedding,
      }, {
        onConflict: "job_id",
      });

    if (error) {
      console.warn(`[saveEmbedding] Supabase error saving embedding for job ${jobId}:`, error);
      // Don't throw - cache is optional
    } else {
      console.log(`[saveEmbedding] Saved embedding for job ${jobId}`);
    }
  } catch (error) {
    console.warn(`[saveEmbedding] Error saving embedding for job ${jobId}:`, error);
    // Don't throw - cache is optional
  }
}

