import { notFound } from "next/navigation";
import { resolveProgrammaticRole } from "@/lib/programmatic/entity-resolver";
import { keywordClusters } from "@/lib/programmatic/keyword-clusters";
import { createServerClient } from "@/lib/supabase/server";
import { rerankJobsByEmbeddingWithScores } from "@/lib/sandbox/programmatic/embedding-reranker";
import type { ProgrammaticJobItem, ProgrammaticRoleSlug } from "@/lib/programmatic/types";


interface JobWithScores {
  id: string;
  title: string;
  company: string;
  location: string;
  keywordScore: number;
  semanticScore: number;
  centroidSimilarity: number;
  finalScore: number;
}

/**
 * Fetches jobs for a role with keywordScore, then uses sandbox reranker to compute all scores
 */
async function getJobsWithScores(
  roleSlug: ProgrammaticRoleSlug
): Promise<JobWithScores[]> {
  const keywords = keywordClusters[roleSlug];
  if (!keywords || keywords.length === 0) {
    return [];
  }

  const supabase = createServerClient();

  // Build OR query for keyword matching
  const keywordConditions = keywords
    .map((keyword) => `title.ilike.%${keyword}%`)
    .join(",");

  // Fetch jobs matching keywords
  const { data: jobRows, error } = await supabase
    .from("jobs")
    .select(
      `
      id,
      title,
      company,
      location,
      slug
    `
    )
    .not("slug", "is", null)
    .or("is_duplicate_of_ats.is.null,is_duplicate_of_ats.eq.false")
    .or(keywordConditions)
    .order("posted_at", { ascending: false, nullsFirst: false })
    .limit(50);

  if (error || !jobRows || jobRows.length === 0) {
    return [];
  }

  // Score jobs based on keyword matches
  const jobsWithKeywordScores = jobRows
    .filter((job: any) => job.slug !== null && job.slug !== undefined)
    .map((job: any) => {
      const titleLower = (job.title || "").toLowerCase();
      let score = 0;

      keywords.forEach((keyword, index) => {
        const keywordLower = keyword.toLowerCase();
        if (titleLower.includes(keywordLower)) {
          const weight = keywords.length - index;
          score += weight;
        }
      });

      return {
        job,
        score,
      };
    })
    .filter((item) => item.score > 0);

  // Deduplicate by job ID
  const jobMap = new Map<string, typeof jobsWithKeywordScores[0]>();
  for (const item of jobsWithKeywordScores) {
    const existing = jobMap.get(item.job.id);
    if (!existing || item.score > existing.score) {
      jobMap.set(item.job.id, item);
    }
  }

  // Normalize keywordScore to 0-1 range
  const maxKeywordScore = Math.max(...Array.from(jobMap.values()).map((item) => item.score), 1);
  const topJobs = Array.from(jobMap.values()).slice(0, 30);

  // Convert to ProgrammaticJobItem format with keywordScore
  const jobsBeforeReranking: ProgrammaticJobItem[] = topJobs.map((item) => {
    const job = item.job;
    const normalizedKeywordScore = maxKeywordScore > 0 ? item.score / maxKeywordScore : 0;

    return {
      id: job.id,
      title: job.title,
      company: job.company ?? "Remote company",
      location: job.location ?? "Remote",
      url: `/jobs/${job.slug}`,
      isRemote: true,
      keywordScore: normalizedKeywordScore,
    } as ProgrammaticJobItem & { keywordScore: number };
  });

  // Use sandbox reranker to compute all scores (semanticScore, centroidSimilarity, finalScore)
  const rerankedJobs = await rerankJobsByEmbeddingWithScores(roleSlug, jobsBeforeReranking);

  // Convert to JobWithScores format for display
  return rerankedJobs.map((job) => ({
    id: job.id,
    title: job.title,
    company: job.company,
    location: job.location,
    keywordScore: job.keywordScore,
    semanticScore: job.semanticScore,
    centroidSimilarity: job.centroidSimilarity,
    finalScore: job.finalScore,
  }));
}

export default async function ProgrammaticPreviewPage({
  params,
}: {
  params: Promise<{ roleSlug: string }>;
}) {
  const { roleSlug } = await params;

  // Validate role slug
  const roleConfig = resolveProgrammaticRole(roleSlug as ProgrammaticRoleSlug);
  if (!roleConfig) {
    notFound();
  }

  // Fetch jobs with scores
  const jobsWithScores = await getJobsWithScores(roleSlug as ProgrammaticRoleSlug);

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="mb-6">
        <h1 className="text-3xl font-bold mb-2">
          Programmatic Preview – {roleConfig.label}
        </h1>
        <p className="text-muted-foreground">
          Inspecting V5 ranking scores (keyword/semantic/centroid/final)
        </p>
      </div>

      <div className="border rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead className="bg-muted">
              <tr>
                <th className="border p-3 text-left font-semibold">Job Title</th>
                <th className="border p-3 text-left font-semibold">Company</th>
                <th className="border p-3 text-right font-semibold">keywordScore</th>
                <th className="border p-3 text-right font-semibold">semanticScore</th>
                <th className="border p-3 text-right font-semibold">centroidSimilarity</th>
                <th className="border p-3 text-right font-semibold">finalScore</th>
              </tr>
            </thead>
            <tbody>
              {jobsWithScores.length === 0 ? (
                <tr>
                  <td colSpan={6} className="border p-4 text-center text-muted-foreground">
                    No jobs found for this role
                  </td>
                </tr>
              ) : (
                jobsWithScores.map((job) => (
                  <tr key={job.id} className="hover:bg-muted/50">
                    <td className="border p-3">{job.title}</td>
                    <td className="border p-3">{job.company}</td>
                    <td className="border p-3 text-right font-mono text-sm">
                      {job.keywordScore.toFixed(3)}
                    </td>
                    <td className="border p-3 text-right font-mono text-sm">
                      {job.semanticScore.toFixed(3)}
                    </td>
                    <td className="border p-3 text-right font-mono text-sm">
                      {job.centroidSimilarity.toFixed(3)}
                    </td>
                    <td className="border p-3 text-right font-mono font-semibold">
                      {job.finalScore.toFixed(3)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="mt-4 text-sm text-muted-foreground">
        <p>
          Showing top {jobsWithScores.length} jobs sorted by finalScore (V5 formula: 0.4 × keyword + 0.3 × semantic + 0.3 × centroid)
        </p>
      </div>
    </div>
  );
}

