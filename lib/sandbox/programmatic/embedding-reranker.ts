import OpenAI from "openai";
import type { ProgrammaticJobItem, ProgrammaticRoleSlug } from "@/lib/programmatic/types";
import { resolveProgrammaticRole } from "@/lib/programmatic/entity-resolver";
import { getCachedEmbedding, saveEmbedding } from "@/lib/programmatic/vector-cache";
import { getCentroid } from "./centroid-cache";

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
 * Computes cosine similarity between two embedding vectors
 */
function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length || a.length === 0) {
    return 0;
  }

  let dotProduct = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < a.length; i++) {
    dotProduct += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }

  const denominator = Math.sqrt(normA) * Math.sqrt(normB);
  if (denominator === 0) {
    return 0;
  }

  return dotProduct / denominator;
}

/**
 * Normalizes cosine similarity from [-1, 1] range to [0, 1] range
 * Formula: (sim + 1) / 2
 */
function toUnitRange(sim: number | null): number {
  if (sim == null) return 0;
  // cosine similarity typically [-1, 1]
  return (sim + 1) / 2;
}

/**
 * V5: Reranks jobs by embedding similarity with hybrid centroid system
 * Uses formula: finalScore = 0.4 * keywordScore + 0.3 * semanticScore + 0.3 * centroidSimilarity
 * Falls back to V4 formula (0.5 * keywordScore + 0.5 * semanticScore) if centroid is missing
 */
export async function rerankJobsByEmbedding(
  role: ProgrammaticRoleSlug,
  jobs: ProgrammaticJobItem[]
): Promise<ProgrammaticJobItem[]> {
  try {
    // Get role label for query construction
    const roleConfig = resolveProgrammaticRole(role);
    if (!roleConfig) {
      console.warn(`[rerankJobsByEmbedding] Unknown role: ${role}, skipping reranking`);
      return jobs;
    }

    // Build query text: "remote {role label} jobs – best matches for {role}"
    const queryText = `remote ${roleConfig.label} jobs – best matches for ${roleConfig.label}`;

    // Embed query text
    const queryEmbedding = await embedText(queryText);
    if (queryEmbedding.length === 0) {
      console.warn("[rerankJobsByEmbedding] Failed to embed query, skipping reranking");
      return jobs;
    }

    // V5: Load centroid once (via centroid-cache)
    const centroid = await getCentroid(role);
    if (!centroid || centroid.length === 0) {
      console.warn(`[rerankJobsByEmbedding] Centroid missing for ${role}, using V4 formula (without centroid)`);
    }

    // Embed each job and compute similarities
    const jobsWithScores = await Promise.all(
      jobs.map(async (job) => {
        // Safety guard: skip if job.id is missing/null
        if (!job.id) {
          console.warn("[embedding-reranker] Missing job.id, skipping cache");
          return { job, semanticScore: 0, centroidSimilarity: 0 };
        }

        // Build jobText = job.title + " " + (job.location ?? "") + " " + (job.company ?? "")
        const jobText = `${job.title} ${job.location ?? ""} ${job.company ?? ""}`.trim();

        // Try to get cached embedding first
        let jobEmbedding = await getCachedEmbedding(job.id);
        
        // If not cached, generate and save it
        if (!jobEmbedding || jobEmbedding.length === 0) {
          jobEmbedding = await embedText(jobText);
          if (jobEmbedding.length > 0) {
            // Save to cache (non-blocking, errors are handled internally)
            saveEmbedding(job.id, jobEmbedding).catch(() => {
              // Ignore cache save errors
            });
          }
        }

        if (jobEmbedding.length === 0) {
          // If embedding fails for this job, assign scores 0 (will be sorted last)
          return { job, semanticScore: 0, centroidSimilarity: 0 };
        }

        // Compute semantic similarity (query embedding vs job embedding)
        const semanticRaw = cosineSimilarity(queryEmbedding, jobEmbedding);
        const semanticScore = toUnitRange(semanticRaw);

        // V5: Compute centroid similarity if centroid exists
        let centroidRaw: number | null = null;
        if (centroid && centroid.length > 0) {
          centroidRaw = cosineSimilarity(jobEmbedding, centroid);
        }
        const centroidSimilarity = toUnitRange(centroidRaw);

        // Assign scores via object spread
        const jobWithScores = {
          ...job,
          semanticScore,
          centroidSimilarity,
        };
        
        return { job: jobWithScores, semanticScore, centroidSimilarity };
      })
    );

    // V5: Compute final score with hybrid formula
    // finalScore = 0.4 * keywordScore + 0.3 * semanticScore + 0.3 * centroidSimilarity
    // Fallback to V4 if centroid is missing: finalScore = 0.5 * keywordScore + 0.5 * semanticScore
    const jobsWithFinalScore = jobsWithScores.map((item) => {
      const job = item.job as any;
      const keywordScore = job.keywordScore ?? 0;
      const semanticScore = item.semanticScore;
      const centroidSimilarity = item.centroidSimilarity;

      let finalScore: number;
      if (centroid && centroid.length > 0) {
        // V5 formula: hybrid with centroid
        finalScore = 
          0.4 * keywordScore +
          0.3 * semanticScore +
          0.3 * centroidSimilarity;
      } else {
        // V4 fallback: without centroid
        finalScore = 0.5 * keywordScore + 0.5 * semanticScore;
      }

      return {
        ...job,
        finalScore,
      };
    });

    // Sort by finalScore DESC
    const sortedJobs = jobsWithFinalScore
      .sort((a, b) => {
        const scoreA = (a as any).finalScore ?? 0;
        const scoreB = (b as any).finalScore ?? 0;
        return scoreB - scoreA;
      })
      .map((job) => {
        // Remove internal scoring fields before returning
        const { keywordScore, semanticScore, centroidSimilarity, finalScore, ...cleanJob } = job as any;
        return cleanJob;
      });

    return sortedJobs;
  } catch (error) {
    console.error("[rerankJobsByEmbedding] Error during reranking:", error);
    // Fallback: return jobs unchanged
    return jobs;
  }
}

/**
 * V5: Reranks jobs by embedding similarity with hybrid centroid system (WITH SCORES)
 * Same as rerankJobsByEmbedding but returns jobs with all score fields visible
 * Used by preview pages to display scoring breakdown
 */
export async function rerankJobsByEmbeddingWithScores(
  role: ProgrammaticRoleSlug,
  jobs: ProgrammaticJobItem[]
): Promise<Array<ProgrammaticJobItem & {
  keywordScore: number;
  semanticScore: number;
  centroidSimilarity: number;
  finalScore: number;
}>> {
  try {
    // Get role label for query construction
    const roleConfig = resolveProgrammaticRole(role);
    if (!roleConfig) {
      console.warn(`[rerankJobsByEmbeddingWithScores] Unknown role: ${role}, skipping reranking`);
      return jobs.map((job) => ({
        ...job,
        keywordScore: (job as any).keywordScore ?? 0,
        semanticScore: 0,
        centroidSimilarity: 0,
        finalScore: (job as any).keywordScore ?? 0,
      }));
    }

    // Build query text: "remote {role label} jobs – best matches for {role}"
    const queryText = `remote ${roleConfig.label} jobs – best matches for ${roleConfig.label}`;

    // Embed query text
    const queryEmbedding = await embedText(queryText);
    if (queryEmbedding.length === 0) {
      console.warn("[rerankJobsByEmbeddingWithScores] Failed to embed query, skipping reranking");
      return jobs.map((job) => ({
        ...job,
        keywordScore: (job as any).keywordScore ?? 0,
        semanticScore: 0,
        centroidSimilarity: 0,
        finalScore: (job as any).keywordScore ?? 0,
      }));
    }

    // V5: Load centroid once (via centroid-cache)
    const centroid = await getCentroid(role);
    if (!centroid || centroid.length === 0) {
      console.warn(`[rerankJobsByEmbeddingWithScores] Centroid missing for ${role}, using V4 formula (without centroid)`);
    }

    // Embed each job and compute similarities
    const jobsWithScores = await Promise.all(
      jobs.map(async (job) => {
        // Safety guard: skip if job.id is missing/null
        if (!job.id) {
          console.warn("[embedding-reranker] Missing job.id, skipping cache");
          const keywordScore = (job as any).keywordScore ?? 0;
          return {
            job,
            semanticScore: 0,
            centroidSimilarity: 0,
            keywordScore,
          };
        }

        // Build jobText = job.title + " " + (job.location ?? "") + " " + (job.company ?? "")
        const jobText = `${job.title} ${job.location ?? ""} ${job.company ?? ""}`.trim();

        // Try to get cached embedding first
        let jobEmbedding = await getCachedEmbedding(job.id);
        
        // If not cached, generate and save it
        if (!jobEmbedding || jobEmbedding.length === 0) {
          jobEmbedding = await embedText(jobText);
          if (jobEmbedding.length > 0) {
            // Save to cache (non-blocking, errors are handled internally)
            saveEmbedding(job.id, jobEmbedding).catch(() => {
              // Ignore cache save errors
            });
          }
        }

        const keywordScore = (job as any).keywordScore ?? 0;
        let semanticScore = 0;
        let centroidSimilarity = 0;

        if (jobEmbedding.length > 0) {
          // Compute semantic similarity (query embedding vs job embedding)
          const semanticRaw = cosineSimilarity(queryEmbedding, jobEmbedding);
          semanticScore = toUnitRange(semanticRaw);

          // V5: Compute centroid similarity if centroid exists
          if (centroid && centroid.length > 0) {
            const centroidRaw = cosineSimilarity(jobEmbedding, centroid);
            centroidSimilarity = toUnitRange(centroidRaw);
          }
        }

        return { job, semanticScore, centroidSimilarity, keywordScore };
      })
    );

    // V5: Compute final score with hybrid formula
    // finalScore = 0.4 * keywordScore + 0.3 * semanticScore + 0.3 * centroidSimilarity
    // Fallback to V4 if centroid is missing: finalScore = 0.5 * keywordScore + 0.5 * semanticScore
    const jobsWithFinalScore = jobsWithScores.map((item) => {
      const job = item.job;
      const keywordScore = item.keywordScore;
      const semanticScore = item.semanticScore;
      const centroidSimilarity = item.centroidSimilarity;

      let finalScore: number;
      if (centroid && centroid.length > 0) {
        // V5 formula: hybrid with centroid
        finalScore = 
          0.4 * keywordScore +
          0.3 * semanticScore +
          0.3 * centroidSimilarity;
      } else {
        // V4 fallback: without centroid
        finalScore = 0.5 * keywordScore + 0.5 * semanticScore;
      }

      return {
        ...job,
        keywordScore,
        semanticScore,
        centroidSimilarity,
        finalScore,
      };
    });

    // Sort by finalScore DESC
    const sortedJobs = jobsWithFinalScore.sort((a, b) => {
      return b.finalScore - a.finalScore;
    });

    return sortedJobs;
  } catch (error) {
    console.error("[rerankJobsByEmbeddingWithScores] Error during reranking:", error);
    // Fallback: return jobs with default scores
    return jobs.map((job) => ({
      ...job,
      keywordScore: (job as any).keywordScore ?? 0,
      semanticScore: 0,
      centroidSimilarity: 0,
      finalScore: (job as any).keywordScore ?? 0,
    }));
  }
}

