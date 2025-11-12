import { createClient } from "@supabase/supabase-js";
import { getRemoteJobsConfigOrFallback } from "@/lib/remoteJobsConfig";

const supabase = createClient(
  process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export type JobRow = {
  id: string;
  title: string;
  company: string | null;
  apply_url: string | null;
  skills: string[] | null;
  description?: string | null;
  created_at: string;
};

export function getRecentJobsByTopic(topic: string, limit = 10) {
  return supabase
    .from("jobs")
    .select("id, title, company, apply_url, skills, description, created_at")
    .ilike("title", `%${topic}%`)
    .order("created_at", { ascending: false })
    .limit(limit);
}

export async function getRecentJobsLoosely(
  topic: string,
  poolSize = 50
): Promise<JobRow[]> {
  const { data } = await supabase
    .from("jobs")
    .select("id, title, company, apply_url, skills, description, created_at")
    .order("created_at", { ascending: false })
    .limit(poolSize);

  if (!data?.length) return [];
  const needle = topic.toLowerCase();

  const filtered = data.filter((j) => {
    const inTitle = (j.title || "").toLowerCase().includes(needle);
    const inSkills =
      Array.isArray(j.skills) &&
      j.skills.some((s) => String(s).toLowerCase().includes(needle));
    const inDesc = (j.description || "").toLowerCase().includes(needle);
    return inTitle || inSkills || inDesc;
  });

  return filtered;
}

/** New: get latest jobs regardless of topic (extra context) */
export async function getRecentJobsAny(limit = 50): Promise<JobRow[]> {
  const { data } = await supabase
    .from("jobs")
    .select("id, title, company, apply_url, skills, description, created_at")
    .order("created_at", { ascending: false })
    .limit(limit);
  return data || [];
}

/**
 * Get the most frequent job title keyword from the last 7 days.
 * Returns the topic (keyword) that appears most often in job titles.
 */
export async function getMostFrequentTopicLast7Days(): Promise<string | null> {
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

  // Get all job titles from last 7 days
  const { data } = await supabase
    .from("jobs")
    .select("title")
    .gte("created_at", sevenDaysAgo.toISOString())
    .limit(1000);

  if (!data || data.length === 0) return null;

  // Extract keywords from titles (common tech keywords)
  const keywords = new Map<string, number>();
  const commonTopics = [
    "react", "vue", "angular", "node", "python", "java", "javascript", "typescript",
    "salesforce", "aws", "azure", "gcp", "docker", "kubernetes", "terraform",
    "devops", "frontend", "backend", "fullstack", "mobile", "ios", "android",
    "data", "analytics", "ml", "ai", "design", "ui", "ux", "product", "marketing",
    "sales", "customer", "support", "qa", "testing", "security", "cloud"
  ];

  for (const job of data) {
    const title = (job.title || "").toLowerCase();
    for (const topic of commonTopics) {
      if (title.includes(topic)) {
        keywords.set(topic, (keywords.get(topic) || 0) + 1);
      }
    }
  }

  if (keywords.size === 0) return null;

  // Find most frequent
  let maxCount = 0;
  let mostFrequent = null;
  for (const [topic, count] of keywords.entries()) {
    if (count > maxCount) {
      maxCount = count;
      mostFrequent = topic;
    }
  }

  return mostFrequent;
}

/**
 * Helper function to dedupe array
 */
function dedupe<T>(arr: T[]): T[] {
  return Array.from(new Set(arr));
}

/**
 * Get jobs for outline generation with cascade fallback strategy.
 * Always returns at least some jobs (even if global sample).
 */
export async function getTopicJobsForOutline(
  topic: string,
  opts?: {
    minTarget?: number; // default 12
    strictDays?: number; // default 14
    looseDays?: number; // default 60
  }
): Promise<{
  jobs: JobRow[];
  source: string;
  windowDays: number;
  keywords: string[];
}> {
  const minTarget = opts?.minTarget ?? 12;
  const strictDays = opts?.strictDays ?? 14;
  const looseDays = opts?.looseDays ?? 60;

  // a) Normalize topic
  const normalizedTopic = topic.toLowerCase().trim();

  // b) Get keywords from config
  const cfg = getRemoteJobsConfigOrFallback(normalizedTopic);
  const baseKeywords = dedupe([normalizedTopic, ...(cfg.keywords || [])]);

  // Helper to build ILIKE patterns for Supabase
  // Supabase ILIKE needs patterns like: title.ilike.%react%
  const buildLikePatterns = (keywords: string[]): string[] => {
    const patterns: string[] = [];
    for (const kw of keywords) {
      // Add variations: exact match, with spaces, partial
      patterns.push(kw);
      patterns.push(` ${kw} `);
      patterns.push(`${kw} `);
      patterns.push(` ${kw}`);
    }
    return dedupe(patterns);
  };

  const likePatterns = buildLikePatterns(baseKeywords);

  // Helper to query jobs with date window
  const queryJobsWithWindow = async (
    windowDays: number,
    useStrict: boolean
  ): Promise<JobRow[]> => {
    const since = new Date(
      Date.now() - windowDays * 86400 * 1000
    ).toISOString();

    // Build OR conditions for title and description
    // Supabase .or() expects comma-separated string format: "col1.ilike.%val1%,col2.ilike.%val2%"
    const titleFilters = likePatterns.map((p) => `title.ilike.%${p}%`);
    const descFilters = likePatterns.map((p) => `description.ilike.%${p}%`);

    // Build query
    let query = supabase
      .from("jobs")
      .select("id, title, company, apply_url, skills, description, created_at, posted_at, is_duplicate_of_ats")
      .gte("posted_at", since)
      .order("posted_at", { ascending: false })
      .limit(50); // Fetch more to filter duplicates

    // Apply search filters
    if (useStrict && descFilters.length > 0) {
      // STRICT: both title and description
      query = query.or([...titleFilters, ...descFilters].join(","));
    } else if (titleFilters.length > 0) {
      // LOOSE: title only
      query = query.or(titleFilters.join(","));
    }

    const { data, error } = await query;

    if (error) {
      console.error(`[getTopicJobsForOutline] Query error (${windowDays}d):`, error);
      return [];
    }

    // Filter out duplicates manually
    const filtered = (data || []).filter(
      (job: any) => !job.is_duplicate_of_ats
    ) as JobRow[];

    return filtered.slice(0, 30);
  };

  // Strategy 1: STRICT 14d
  const strict14Jobs = await queryJobsWithWindow(strictDays, true);
  if (strict14Jobs.length >= minTarget) {
    return {
      jobs: strict14Jobs.slice(0, minTarget),
      source: `strict-${strictDays}d`,
      windowDays: strictDays,
      keywords: baseKeywords,
    };
  }

  // Strategy 2: STRICT 7d (fallback)
  if (strictDays === 14) {
    const strict7Jobs = await queryJobsWithWindow(7, true);
    if (strict7Jobs.length >= minTarget) {
      return {
        jobs: strict7Jobs.slice(0, minTarget),
        source: "strict-7d",
        windowDays: 7,
        keywords: baseKeywords,
      };
    }
  }

  // Strategy 3: LOOSE 60d
  const loose60Jobs = await queryJobsWithWindow(looseDays, false);
  if (loose60Jobs.length >= 8) {
    return {
      jobs: loose60Jobs.slice(0, minTarget),
      source: `loose-${looseDays}d`,
      windowDays: looseDays,
      keywords: baseKeywords,
    };
  }

  // Strategy 4: LOOSE 30d (fallback)
  const loose30Jobs = await queryJobsWithWindow(30, false);
  if (loose30Jobs.length >= 5) {
    return {
      jobs: loose30Jobs.slice(0, Math.min(loose30Jobs.length, minTarget)),
      source: "loose-30d",
      windowDays: 30,
      keywords: baseKeywords,
    };
  }

  // Strategy 5: GLOBAL fallback
  const { data: globalJobs } = await supabase
    .from("jobs")
    .select("id, title, company, apply_url, skills, description, created_at, posted_at")
    .or("is_duplicate_of_ats.is.null,is_duplicate_of_ats.eq.false")
    .order("posted_at", { ascending: false })
    .limit(12);

  return {
    jobs: (globalJobs || []) as JobRow[],
    source: "global",
    windowDays: 0,
    keywords: [],
  };
}