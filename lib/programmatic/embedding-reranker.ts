import OpenAI from "openai";
import { ProgrammaticJobItem, ProgrammaticRoleSlug } from "./types";
import { resolveProgrammaticRole } from "./entity-resolver";
import { getCachedEmbedding, saveEmbedding } from "./vector-cache";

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
 * Reranks jobs by embedding similarity to the role query
 * Falls back to returning jobs unchanged if embedding fails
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

    // Embed each job and compute similarity
    const jobsWithSimilarity = await Promise.all(
      jobs.map(async (job) => {
        // Safety guard: skip if job.id is missing/null
        if (!job.id) {
          console.warn("[embedding-reranker] Missing job.id, skipping cache");
          return { job, similarity: 0 };
        }

        console.log("[embedding] Using job.id =", job.id);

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
          // If embedding fails for this job, assign similarity 0 (will be sorted last)
          return { job, similarity: 0 };
        }

        const similarity = cosineSimilarity(queryEmbedding, jobEmbedding);
        
        // Assign semanticScore via object spread (doesn't modify exported type)
        const jobWithScore = {
          ...job,
          semanticScore: similarity,
        };
        
        return { job: jobWithScore, similarity };
      })
    );

    // Sort by similarity DESC
    const sortedJobs = jobsWithSimilarity
      .sort((a, b) => b.similarity - a.similarity)
      .map((item) => item.job);

    return sortedJobs;
  } catch (error) {
    console.error("[rerankJobsByEmbedding] Error during reranking:", error);
    // Fallback: return jobs unchanged
    return jobs;
  }
}

