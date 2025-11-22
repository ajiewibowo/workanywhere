import { createServerClient } from '@/lib/supabase/server';
import { unstable_cache } from 'next/cache';

/**
 * Get the real-time count of jobs for a company from the jobs table.
 * Uses COUNT(*) query for accuracy instead of stale cached fields.
 *
 * @param companyId - The UUID of the company
 * @returns The exact number of jobs for this company
 */
async function getCompanyJobCountUncached(companyId: string): Promise<number> {
  try {
    const supabase = createServerClient();

    const { count, error } = await supabase
      .from('jobs')
      .select('id', { head: true, count: 'exact' })
      .eq('company_id', companyId);

    if (error) {
      console.error(`Error counting jobs for company ${companyId}:`, error);
      return 0;
    }

    return count ?? 0;
  } catch (error) {
    console.error(`Exception counting jobs for company ${companyId}:`, error);
    return 0;
  }
}

/**
 * Get the real-time count of jobs for a company with caching (5 min TTL).
 * Falls back to company_insights or companies table if count query fails.
 *
 * @param companyId - The UUID of the company
 * @param fallbackCount - Optional fallback count from stale fields
 * @returns The exact number of jobs for this company
 */
export async function getCompanyJobCount(
  companyId: string,
  fallbackCount?: number
): Promise<number> {
  const count = await getCompanyJobCountUncached(companyId);

  // If count failed and we have a fallback, use it
  if (count === 0 && fallbackCount !== undefined && fallbackCount > 0) {
    return fallbackCount;
  }

  return count;
}

/**
 * Cached version with 5-minute revalidation.
 * Use this for pages that can tolerate slightly stale counts.
 */
export const getCompanyJobCountCached = unstable_cache(
  async (companyId: string) => getCompanyJobCountUncached(companyId),
  ['company-job-count'],
  {
    revalidate: 300, // 5 minutes
    tags: ['company-jobs'],
  }
);

/**
 * Batch count jobs for multiple companies efficiently.
 * Returns a Map of companyId -> job count.
 *
 * @param companyIds - Array of company UUIDs
 * @returns Map of companyId to job count
 */
export async function getCompanyJobCountsBatch(
  companyIds: string[]
): Promise<Map<string, number>> {
  if (companyIds.length === 0) {
    return new Map();
  }

  try {
    const supabase = createServerClient();

    // Initialize all companies with 0
    const counts = new Map<string, number>();
    for (const companyId of companyIds) {
      counts.set(companyId, 0);
    }

    // For very large batches, we need to chunk the requests
    // Supabase has URL length limits for .in() queries
    const CHUNK_SIZE = 100;
    const chunks: string[][] = [];

    for (let i = 0; i < companyIds.length; i += CHUNK_SIZE) {
      chunks.push(companyIds.slice(i, i + CHUNK_SIZE));
    }

    // Query each chunk
    for (const chunk of chunks) {
      const { data, error } = await supabase
        .from('jobs')
        .select('company_id')
        .in('company_id', chunk);

      if (error) {
        console.error('Error batch counting jobs (chunk):', error);
        // Continue with next chunk instead of failing completely
        continue;
      }

      // Count jobs
      if (data) {
        for (const job of data) {
          const currentCount = counts.get(job.company_id) ?? 0;
          counts.set(job.company_id, currentCount + 1);
        }
      }
    }

    return counts;
  } catch (error) {
    console.error('Exception batch counting jobs:', error);
    // Return map with all zeros instead of empty map
    const fallbackCounts = new Map<string, number>();
    for (const companyId of companyIds) {
      fallbackCounts.set(companyId, 0);
    }
    return fallbackCounts;
  }
}

/**
 * Cached batch version with 5-minute revalidation.
 */
export const getCompanyJobCountsBatchCached = unstable_cache(
  async (companyIds: string[]) => {
    const map = await getCompanyJobCountsBatch(companyIds);
    // Convert Map to object for caching
    return Object.fromEntries(map);
  },
  ['company-job-counts-batch'],
  {
    revalidate: 300, // 5 minutes
    tags: ['company-jobs'],
  }
);
