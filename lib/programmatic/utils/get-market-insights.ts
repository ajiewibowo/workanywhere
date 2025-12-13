import { createServerClient } from "@/lib/supabase/server";
import { keywordClusters } from "../keyword-clusters";
import { ProgrammaticRoleSlug } from "../types";
import { getCanonicalRoleJobAliases } from "../data/canonical-role-job-aliases";

export interface MarketInsights {
  count: number;
  topCompanies: { id: string; name: string }[];
  topTech: string[];
}

/**
 * Get market insights for a programmatic role
 * Returns active job count, top hiring companies, and dominant tech stack
 * Server-only utility
 */
export async function getMarketInsights(
  roleSlug: ProgrammaticRoleSlug
): Promise<MarketInsights> {
  try {
    let keywords = keywordClusters[roleSlug];
    
    // STEP 5: Fallback to canonical role aliases if keywordClusters is empty
    if (!keywords || keywords.length === 0) {
      const aliases = getCanonicalRoleJobAliases(roleSlug);
      if (aliases.length > 0) {
        keywords = aliases;
      } else {
        return { count: 0, topCompanies: [], topTech: [] };
      }
    }

    const supabase = createServerClient();

    // Build OR query for keyword matching (same as data-loader)
    const keywordConditions = keywords
      .map((keyword) => `title.ilike.%${keyword}%`)
      .join(",");

    // Fetch active jobs matching keywords
    const { data: jobRows, error } = await supabase
      .from("jobs")
      .select(
        `
        id,
        title,
        company_id,
        skills,
        companies (
          id,
          name
        )
      `
      )
      .not("company_id", "is", null)
      .or("is_duplicate_of_ats.is.null,is_duplicate_of_ats.eq.false")
      .or(keywordConditions)
      .limit(200); // Get more jobs for better market insights

    if (error) {
      console.error(`[getMarketInsights] Error for ${roleSlug}:`, error);
      return { count: 0, topCompanies: [], topTech: [] };
    }

    if (!jobRows || jobRows.length === 0) {
      return { count: 0, topCompanies: [], topTech: [] };
    }

    // Count total active jobs
    const count = jobRows.length;

    // Count jobs per company
    const companyCountMap = new Map<string, { id: string; name: string; count: number }>();
    for (const job of jobRows) {
      if (!job.company_id || !job.companies) continue;

      const companyId = job.company_id;
      // Handle both object and array types from Supabase
      const companyData = Array.isArray(job.companies) ? job.companies[0] : job.companies;
      const companyName = companyData?.name || "Unknown";

      const existing = companyCountMap.get(companyId);
      if (existing) {
        existing.count++;
      } else {
        companyCountMap.set(companyId, {
          id: companyId,
          name: companyName,
          count: 1,
        });
      }
    }

    // Get top 3 companies by job count
    const topCompanies = Array.from(companyCountMap.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 3)
      .map((c) => ({ id: c.id, name: c.name }));

    // Aggregate skills/tech stack
    const techCountMap = new Map<string, number>();
    for (const job of jobRows) {
      if (!job.skills || !Array.isArray(job.skills)) continue;

      for (const skill of job.skills) {
        if (typeof skill === "string" && skill.trim()) {
          const normalized = skill.trim();
          techCountMap.set(normalized, (techCountMap.get(normalized) || 0) + 1);
        }
      }
    }

    // Get top 5 tech by frequency
    const topTech = Array.from(techCountMap.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([tech]) => tech);

    return {
      count,
      topCompanies,
      topTech,
    };
  } catch (error) {
    console.error(`[getMarketInsights] Error for ${roleSlug}:`, error);
    return { count: 0, topCompanies: [], topTech: [] };
  }
}
