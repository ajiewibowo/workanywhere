import type { ProgrammaticJobItem, ProgrammaticRoleSlug } from "@/lib/programmatic/types";
import { isV5, getRankingVersion } from "./ranking-version";
import { rerankJobsByEmbeddingWithScores } from "./embedding-reranker";

/**
 * Adapter for ranking jobs that routes to V4 or V5 pipeline based on feature flag
 * 
 * V4: Uses legacy pipeline from lib/programmatic/embedding-reranker.ts
 *      SUGGESTION: To use V4, import rerankJobsByEmbedding from "@/lib/programmatic/embedding-reranker"
 *      Then apply hybrid scoring: finalScore = 0.5 * keywordScore + 0.5 * semanticScore
 * 
 * V5: Uses sandbox reranker with centroid support (auto-fallback to V4 hybrid if centroid missing)
 */
export async function rankJobsForRoleV5(
  roleSlug: ProgrammaticRoleSlug,
  jobs: ProgrammaticJobItem[]
): Promise<ProgrammaticJobItem[]> {
  const version = getRankingVersion();
  
  console.log(`[V5-RANKING] Role=${roleSlug}, version=${version}`);

  if (!isV5()) {
    // V4: Use legacy pipeline
    // SUGGESTION: Import from "@/lib/programmatic/embedding-reranker" instead of sandbox
    // The legacy rerankJobsByEmbedding returns jobs with semanticScore attached
    // Then apply V4 hybrid scoring: finalScore = 0.5 * keywordScore + 0.5 * semanticScore
    const { rerankJobsByEmbedding } = await import("@/lib/programmatic/embedding-reranker");
    const rerankedJobs = await rerankJobsByEmbedding(roleSlug, jobs);
    
    // Apply V4 hybrid scoring
    const jobsWithHybridScore = rerankedJobs.map((job) => {
      const keywordScore = (job as any).keywordScore ?? 0;
      const semanticScore = (job as any).semanticScore ?? 0;
      
      // V4 formula: finalScore = 0.5 * keywordScore + 0.5 * semanticScore
      const finalScore = semanticScore !== undefined
        ? keywordScore * 0.5 + semanticScore * 0.5
        : keywordScore;
      
      return {
        ...job,
        finalScore,
      };
    });
    
    // Sort by finalScore DESC
    const sortedJobs = jobsWithHybridScore.sort((a, b) => {
      const scoreA = (a as any).finalScore ?? 0;
      const scoreB = (b as any).finalScore ?? 0;
      return scoreB - scoreA;
    });
    
    // Remove internal scoring fields
    return sortedJobs.map((job) => {
      const { keywordScore, semanticScore, finalScore, ...cleanJob } = job as any;
      return cleanJob;
    });
  }

  // V5: Use sandbox reranker (already includes V4 fallback if centroid missing)
  const rerankedJobsWithScores = await rerankJobsByEmbeddingWithScores(roleSlug, jobs);
  
  // Sandbox reranker already computes finalScore and sorts
  // Just remove internal scoring fields before returning
  return rerankedJobsWithScores.map((job) => {
    const { keywordScore, semanticScore, centroidSimilarity, finalScore, ...cleanJob } = job as any;
    return cleanJob;
  });
}

