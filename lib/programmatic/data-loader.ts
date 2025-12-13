import { ProgrammaticJobItem, ProgrammaticRoleSlug } from "./types";
import { keywordClusters } from "./keyword-clusters";
import { createServerClient } from "@/lib/supabase/server";
import { getCanonicalRoleJobAliases } from "./data/canonical-role-job-aliases";
// SUGGESTION: Ranking is now handled by ranking-adapter.ts which routes to V4 or V5 based on PROGRAMMATIC_RANKING_VERSION env var
// Legacy import kept for reference but not used directly:
// import { rerankJobsByEmbedding } from "./embedding-reranker";
import { rankJobsForRoleV5 } from "@/lib/sandbox/programmatic/ranking-adapter";
import { normalizeJob } from "./data/job-normalizer";

/**
 * Loads real jobs from Supabase for a given programmatic role
 * Uses keyword clusters to match jobs by title (V2 - Keyword Cluster Engine)
 * Then reranks using embedding similarity with pgvector caching (V4 - Hybrid Ranking Engine)
 */
export async function loadProgrammaticJobsForRole(
  slug: ProgrammaticRoleSlug
): Promise<ProgrammaticJobItem[]> {
  try {
    let keywords = keywordClusters[slug];
    
    // STEP 5: Fallback to canonical role aliases if keywordClusters is empty
    if (!keywords || keywords.length === 0) {
      const aliases = getCanonicalRoleJobAliases(slug);
      if (aliases.length > 0) {
        keywords = aliases;
        console.log(`[loadProgrammaticJobsForRole] Using aliases for ${slug}:`, aliases.slice(0, 3));
      } else {
        return [];
      }
    }

    const supabase = createServerClient();

    // Build OR query for keyword matching: title.ilike.%keyword1%,title.ilike.%keyword2%,...
    const keywordConditions = keywords
      .map((keyword) => `title.ilike.%${keyword}%`)
      .join(",");

    // Fetch up to 50 jobs matching any keyword
    const { data: jobRows, error } = await supabase
      .from("jobs")
      .select(
        `
        id,
        title,
        company,
        company_id,
        location,
        remote_type,
        salary,
        slug,
        posted_at,
        created_at,
        updated_at,
        companies (
          id,
          name,
          slug,
          logo_url
        )
      `
      )
      .not("slug", "is", null)
      .or("is_duplicate_of_ats.is.null,is_duplicate_of_ats.eq.false")
      .or(keywordConditions)
      .order("posted_at", { ascending: false, nullsFirst: false })
      .limit(50); // Fetch up to 50 jobs for scoring and filtering

    if (error) {
      console.error(
        `[loadProgrammaticJobsForRole] Supabase error for ${slug}:`,
        error
      );
      // Fallback: return empty array on error
      return [];
    }

    if (!jobRows || jobRows.length === 0) {
      return [];
    }

    // Score jobs based on keyword matches
    // Higher weight for keywords appearing earlier in cluster array
    const jobsWithScores = jobRows
      .filter((job: any) => job.slug !== null && job.slug !== undefined)
      .map((job: any) => {
        const titleLower = (job.title || "").toLowerCase();
        let score = 0;

        // Calculate relevance score
        // Earlier keywords in array get higher weight
        keywords.forEach((keyword, index) => {
          const keywordLower = keyword.toLowerCase();
          if (titleLower.includes(keywordLower)) {
            // Weight decreases as index increases (earlier = higher weight)
            const weight = keywords.length - index;
            score += weight;
          }
        });

        return {
          job,
          score,
        };
      })
      .filter((item) => item.score > 0); // Only keep jobs with at least one keyword match

    // Deduplicate by job ID (keep highest scored version)
    const jobMap = new Map<string, typeof jobsWithScores[0]>();
    for (const item of jobsWithScores) {
      const existing = jobMap.get(item.job.id);
      if (!existing || item.score > existing.score) {
        jobMap.set(item.job.id, item);
      }
    }

    // Sort by score DESC, then posted_at DESC
    const sortedJobs = Array.from(jobMap.values()).sort((a, b) => {
      if (a.score !== b.score) {
        return b.score - a.score; // Higher score first
      }
      // If scores are equal, sort by posted_at DESC
      const aDate = a.job.posted_at ? new Date(a.job.posted_at).getTime() : 0;
      const bDate = b.job.posted_at ? new Date(b.job.posted_at).getTime() : 0;
      return bDate - aDate;
    });

    // Take top 50 jobs (before embedding reranking)
    const top50Jobs = sortedJobs.slice(0, 50);

    // Map to ProgrammaticJobItem format with keywordScore attached
    // Normalize keywordScore to 0-1 range for hybrid scoring
    const maxKeywordScore = Math.max(...top50Jobs.map((item) => item.score), 1);
    const jobsBeforeReranking = top50Jobs.map((item) => {
      const job = item.job;
      const company = job.companies ?? null;
      const companyName =
        company?.name ?? job.company ?? "Remote company";

      // Determine if remote based on remote_type
      const isRemote =
        job.remote_type === "remote" || job.remote_type === "hybrid";

      // Normalize keywordScore to 0-1 range
      const normalizedKeywordScore = maxKeywordScore > 0 ? item.score / maxKeywordScore : 0;

      return {
        id: job.id,
        title: job.title,
        company: companyName,
        location: job.location ?? "Remote",
        salary: job.salary ?? undefined,
        url: `/jobs/${job.slug}`,
        isRemote,
        keywordScore: normalizedKeywordScore,
        // Pass raw data for enrichment
        posted_at: job.posted_at,
        created_at: job.created_at,
        updated_at: job.updated_at,
        remote_type: job.remote_type,
        companies: company,
      };
    });

    // Ranking via adapter (routes to V4 or V5 based on PROGRAMMATIC_RANKING_VERSION env var)
    // Adapter handles: V4 legacy pipeline or V5 sandbox reranker with centroid support
    const rerankedJobs = await rankJobsForRoleV5(slug, jobsBeforeReranking);

    // Take top 12 after ranking (adapter already sorts by finalScore)
    const jobs = rerankedJobs.slice(0, 12);

    // Enrich jobs dengan logo, badges, timestamp yang sudah normalized
    const enrichedJobs = jobs.map((job: any) => {
      try {
        const normalized = normalizeJob(job);
        return {
          ...job,
          company_logo_url: normalized.company_logo_url,
          posted_at: normalized.posted_at,
          badges: normalized.badges,
        };
      } catch (err) {
        console.error("[loadProgrammaticJobsForRole] normalizeJob error:", err);
        return job;
      }
    });

    // Sort by latest posted_at (most recent first)
    enrichedJobs.sort((a, b) => {
      if (!a.posted_at || !b.posted_at) return 0;
      return new Date(b.posted_at).getTime() - new Date(a.posted_at).getTime();
    });

    return enrichedJobs;
  } catch (error) {
    console.error(
      `[loadProgrammaticJobsForRole] Error fetching jobs for ${slug}:`,
      error
    );
    // Fallback: return empty array on any error
    return [];
  }
}


