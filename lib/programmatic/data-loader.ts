/**
 * Data Loader for Programmatic Engine v1
 * 
 * Loads data for entities (currently jobs for roles).
 * 
 * TODO: Wire real jobs query here with proper role matching
 */

import { createServerClient } from "@/lib/supabase/server";
import { getJobsByKeywords } from "@/lib/jobs";
import type { RoleEntity } from "./entity-resolver";

export interface ProgrammaticJob {
  id: string;
  title: string;
  companyName: string;
  locationText?: string;
  url: string;
}

/**
 * Loads jobs for a given role entity
 * 
 * Uses existing getJobsByKeywords utility to search for jobs matching the role name.
 * Falls back to a simple Supabase query if needed.
 * 
 * @param entity - The role entity to load jobs for
 * @returns Array of ProgrammaticJob objects
 */
export async function loadJobsForRole(entity: RoleEntity): Promise<ProgrammaticJob[]> {
  try {
    // Try to use existing job fetching utilities
    // Use the role name as a keyword to search for matching jobs
    const keywords = [entity.name.toLowerCase(), entity.slug];
    
    // Use getJobsByKeywords which searches in title and skills
    const jobs = await getJobsByKeywords(keywords, 20);

    if (jobs.length === 0) {
      // Fallback: try a simple title search
      return await loadJobsByTitleSearch(entity);
    }

    // Transform to ProgrammaticJob format
    return jobs
      .filter((job) => job.slug) // Only include jobs with slugs
      .map((job) => ({
        id: job.id,
        title: job.title,
        companyName: job.company_name || job.company || "Unknown Company",
        locationText: job.location || undefined,
        url: job.slug ? `/jobs/${job.slug}` : job.apply_url || job.source_url,
      }));
  } catch (error) {
    console.error(`[loadJobsForRole] Error loading jobs for role ${entity.slug}:`, error);
    // Return empty array on error (graceful degradation)
    return [];
  }
}

/**
 * Fallback: Load jobs by simple title search
 */
async function loadJobsByTitleSearch(entity: RoleEntity): Promise<ProgrammaticJob[]> {
  try {
    const supabase = createServerClient();

    // Simple title search using ILIKE
    const { data: jobRows, error } = await supabase
      .from("jobs")
      .select("id, title, company, location, slug, apply_url, source_url")
      .ilike("title", `%${entity.name}%`)
      .not("slug", "is", null)
      .or("is_duplicate_of_ats.is.null,is_duplicate_of_ats.eq.false")
      .order("posted_at", { ascending: false })
      .limit(20);

    if (error) {
      console.error("[loadJobsByTitleSearch] Supabase error:", error);
      return [];
    }

    if (!jobRows || jobRows.length === 0) {
      return [];
    }

    return jobRows.map((job) => ({
      id: job.id,
      title: job.title,
      companyName: job.company || "Unknown Company",
      locationText: job.location || undefined,
      url: job.slug ? `/jobs/${job.slug}` : job.apply_url || job.source_url,
    }));
  } catch (error) {
    console.error("[loadJobsByTitleSearch] Error:", error);
    return [];
  }
}

