import OpenAI from "openai";
import { createServerClient } from "@/lib/supabase/server";
import { saveCentroid } from "./centroid-cache";
import { resolveProgrammaticRole } from "@/lib/programmatic/entity-resolver";
import { keywordClusters } from "@/lib/programmatic/keyword-clusters";
import type { ProgrammaticRoleSlug } from "@/lib/programmatic/types";

/**
 * Gets OpenAI client instance (lazy initialization)
 * Returns null if API key is not configured
 */
function getOpenAIClient(): OpenAI | null {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return null;
  }
  return new OpenAI({ apiKey });
}

/**
 * Embeds text using OpenAI text-embedding-3-small model
 * Returns empty array on error (fallback behavior)
 */
async function embedText(text: string): Promise<number[]> {
  try {
    const client = getOpenAIClient();
    if (!client) {
      console.warn("[embedText] OPENAI_API_KEY not configured, skipping embedding");
      return [];
    }

    const response = await client.embeddings.create({
      model: "text-embedding-3-small",
      input: text,
    });

    return response.data[0]?.embedding ?? [];
  } catch (error) {
    console.error("[embedText] Error embedding text:", error);
    return [];
  }
}

/**
 * Computes mean (average) of multiple embedding vectors
 * Returns empty array if inputs are invalid
 */
function meanEmbeddings(embeddings: number[][]): number[] {
  if (!embeddings || embeddings.length === 0) {
    return [];
  }

  // Filter out empty embeddings
  const validEmbeddings = embeddings.filter((emb) => emb && emb.length > 0);
  if (validEmbeddings.length === 0) {
    return [];
  }

  const dimension = validEmbeddings[0].length;
  
  // Verify all embeddings have same dimension
  if (!validEmbeddings.every((emb) => emb.length === dimension)) {
    console.warn("[meanEmbeddings] Embeddings have different dimensions, skipping");
    return [];
  }

  // Compute mean
  const mean = new Array(dimension).fill(0);
  for (const emb of validEmbeddings) {
    for (let i = 0; i < dimension; i++) {
      mean[i] += emb[i];
    }
  }

  for (let i = 0; i < dimension; i++) {
    mean[i] /= validEmbeddings.length;
  }

  return mean;
}

/**
 * Fetches job embeddings for a role from Supabase
 * Uses keyword clusters to find matching jobs, then gets their embeddings
 * Returns array of embeddings (limit 50-200)
 */
async function fetchJobEmbeddingsForRole(
  roleSlug: ProgrammaticRoleSlug,
  limit: number = 150
): Promise<number[][]> {
  try {
    const keywords = keywordClusters[roleSlug];
    if (!keywords || keywords.length === 0) {
      console.warn(`[fetchJobEmbeddingsForRole] No keywords found for role ${roleSlug}`);
      return [];
    }

    const supabase = createServerClient();

    // Build OR query for keyword matching: title.ilike.%keyword1%,title.ilike.%keyword2%,...
    const keywordConditions = keywords
      .map((keyword) => `title.ilike.%${keyword}%`)
      .join(",");

    // First, fetch job IDs that match this role's keywords
    const { data: jobRows, error: jobsError } = await supabase
      .from("jobs")
      .select("id")
      .not("slug", "is", null)
      .or("is_duplicate_of_ats.is.null,is_duplicate_of_ats.eq.false")
      .or(keywordConditions)
      .order("posted_at", { ascending: false, nullsFirst: false })
      .limit(limit);

    if (jobsError) {
      console.warn(`[fetchJobEmbeddingsForRole] Error fetching jobs for role ${roleSlug}:`, jobsError);
      return [];
    }

    if (!jobRows || jobRows.length === 0) {
      console.warn(`[fetchJobEmbeddingsForRole] No jobs found for role ${roleSlug}`);
      return [];
    }

    const jobIds = jobRows.map((row) => row.id).filter((id): id is string => !!id);

    // Now fetch embeddings for these job IDs
    const { data: embeddingRows, error: embeddingError } = await supabase
      .from("programmatic_job_embeddings")
      .select("embedding")
      .in("job_id", jobIds);

    if (embeddingError) {
      console.warn(`[fetchJobEmbeddingsForRole] Error fetching embeddings for role ${roleSlug}:`, embeddingError);
      return [];
    }

    if (!embeddingRows || embeddingRows.length === 0) {
      console.warn(`[fetchJobEmbeddingsForRole] No embeddings found for jobs matching role ${roleSlug}`);
      return [];
    }

    // Extract embeddings and filter out nulls
    const embeddings = embeddingRows
      .map((row) => row.embedding)
      .filter((emb): emb is number[] => emb !== null && emb !== undefined && Array.isArray(emb));

    return embeddings;
  } catch (error) {
    console.error(`[fetchJobEmbeddingsForRole] Error fetching job embeddings for role ${roleSlug}:`, error);
    return [];
  }
}

/**
 * Generates hybrid centroid for a role
 * Centroid = mean([textRoleEmbedding, mean(jobEmbeddings[0..N])])
 * Falls back to text-only centroid if job embeddings are empty
 * 
 * Steps:
 * 1. Fetch text role embedding (using embedText)
 * 2. Fetch job embeddings for role (limit 50-200)
 * 3. Compute hybrid centroid OR fallback to text-only
 * 4. Save centroid to cache
 * 
 * Returns object with success status, roleSlug, mode, and updated_at
 */
export async function generateCentroidForRole(
  roleSlug: ProgrammaticRoleSlug
): Promise<{
  success: boolean;
  roleSlug: string;
  mode?: "hybrid" | "text-only";
  updated_at?: string;
  error?: string;
}> {
  try {
    const roleConfig = resolveProgrammaticRole(roleSlug);
    if (!roleConfig) {
      return {
        success: false,
        roleSlug,
        error: `Unknown role: ${roleSlug}`,
      };
    }

    // Step 1: Fetch text role embedding first
    // Build query text: "remote {role label} jobs – best matches for {role}"
    const queryText = `remote ${roleConfig.label} jobs – best matches for ${roleConfig.label}`;
    console.log(`[generateCentroidForRole] Embedding text: "${queryText}"`);
    
    const textEmbedding = await embedText(queryText);
    if (textEmbedding.length === 0) {
      return {
        success: false,
        roleSlug,
        error: `Failed to generate text embedding for role ${roleSlug}`,
      };
    }

    // Step 2: Fetch job embeddings (limit 150 for good coverage)
    console.log(`[generateCentroidForRole] Fetching job embeddings for ${roleSlug}...`);
    const jobEmbeddings = await fetchJobEmbeddingsForRole(roleSlug, 150);
    
    let centroid: number[];
    let mode: "hybrid" | "text-only";

    if (!jobEmbeddings || jobEmbeddings.length === 0) {
      console.warn(
        `[centroid-generator] No job embeddings found for role ${roleSlug}, falling back to text-only centroid`
      );
      centroid = textEmbedding;
      mode = "text-only";
    } else {
      console.log(`[generateCentroidForRole] Found ${jobEmbeddings.length} job embeddings`);

      // Step 3: Compute hybrid centroid
      // centroid = mean([textEmbedding, mean(jobEmbeddings)])
      const meanJobEmbedding = meanEmbeddings(jobEmbeddings);
      if (meanJobEmbedding.length === 0) {
        console.warn(
          `[centroid-generator] Failed to compute mean of job embeddings for role ${roleSlug}, falling back to text-only centroid`
        );
        centroid = textEmbedding;
        mode = "text-only";
      } else {
        const hybridCentroid = meanEmbeddings([textEmbedding, meanJobEmbedding]);
        if (hybridCentroid.length === 0) {
          console.warn(
            `[centroid-generator] Failed to compute hybrid centroid for role ${roleSlug}, falling back to text-only centroid`
          );
          centroid = textEmbedding;
          mode = "text-only";
        } else {
          centroid = hybridCentroid;
          mode = "hybrid";
          console.log(`[generateCentroidForRole] Computed hybrid centroid (dimension: ${centroid.length})`);
        }
      }
    }

    // Step 4: Save centroid
    await saveCentroid(roleSlug, centroid);

    const updated_at = new Date().toISOString();

    return {
      success: true,
      roleSlug,
      mode,
      updated_at,
    };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error(`[generateCentroidForRole] Error generating centroid for role ${roleSlug}:`, error);
    return {
      success: false,
      roleSlug,
      error: errorMessage,
    };
  }
}

