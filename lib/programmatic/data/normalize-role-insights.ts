// lib/programmatic/data/normalize-role-insights.ts
/**
 * Normalize ROLE_INSIGHTS_DATA to ensure minimum required fields
 * 
 * Applies category-based fallbacks when data is missing.
 * Non-destructive: only fills gaps, never overrides existing data.
 */

import type { RoleInsightsData } from "@/lib/roles/get-role-insights-data";
import type { RoleCategory } from "@/lib/programmatic/role-factory/ProgrammaticRoleConfig";
import {
  CATEGORY_SALARY_RANGES,
  CATEGORY_SKILLS,
  CATEGORY_MARKET_TRENDS,
  getCategoryRelatedRoles,
} from "./role-insights-fallbacks";

export interface NormalizationLog {
  field: string;
  category: RoleCategory;
  applied: boolean;
}

/**
 * Normalize role insights data with category-based fallbacks
 *
 * @param data - The role insights data to normalize
 * @param category - The role category for fallback selection
 * @param currentSlug - Optional current role slug for computing matchScore
 * @returns Normalized data and log of applied fallbacks
 */
export function normalizeRoleInsights(
  data: RoleInsightsData,
  category: RoleCategory,
  currentSlug?: string,
): {
  normalized: RoleInsightsData;
  logs: NormalizationLog[];
} {
  const logs: NormalizationLog[] = [];
  const normalized = { ...data };

  // 1) Normalize Salary
  if (!normalized.salary.low || !normalized.salary.high) {
    const fallback = CATEGORY_SALARY_RANGES[category];
    if (fallback) {
      normalized.salary = {
        low: normalized.salary.low ?? fallback.low,
        high: normalized.salary.high ?? fallback.high,
        median: normalized.salary.median ?? null,
      };
      logs.push({ field: "salary", category, applied: true });
      console.log(
        `[ROLE_INSIGHTS_DATA][NORMALIZED][salary][${category}]`,
        `low=${normalized.salary.low}, high=${normalized.salary.high}`,
      );
    }
  }

  // 2) Normalize Skills (minimum 5)
  if (!normalized.keySkills || normalized.keySkills.length < 5) {
    const fallbackSkills = CATEGORY_SKILLS[category] || [];
    if (fallbackSkills.length > 0) {
      // Merge existing skills with fallback, avoiding duplicates
      const existingLower = (normalized.keySkills || []).map(s => s.toLowerCase());
      const additionalSkills = fallbackSkills
        .filter(skill => !existingLower.includes(skill.toLowerCase()))
        .slice(0, Math.max(0, 5 - (normalized.keySkills?.length || 0)));
      
      normalized.keySkills = [
        ...(normalized.keySkills || []),
        ...additionalSkills,
      ];
      
      if (additionalSkills.length > 0) {
        logs.push({ field: "keySkills", category, applied: true });
        console.log(
          `[ROLE_INSIGHTS_DATA][NORMALIZED][keySkills][${category}]`,
          `added ${additionalSkills.length} skills, total=${normalized.keySkills.length}`,
        );
      }
    }
  }

  // 3) Normalize Related Roles (minimum 3)
  // CRITICAL: All fallback roles MUST have computed matchScore (never null)
  if (!normalized.relatedRoles || normalized.relatedRoles.length < 3) {
    const fallbackRelated = getCategoryRelatedRoles(category, 3, currentSlug);
    if (fallbackRelated.length > 0) {
      // Merge existing with fallback, avoiding duplicates
      const existingSlugs = new Set((normalized.relatedRoles || []).map(r => r.slug));
      const additionalRelated = fallbackRelated
        .filter(role => !existingSlugs.has(role.slug))
        .slice(0, Math.max(0, 3 - (normalized.relatedRoles?.length || 0)));

      normalized.relatedRoles = [
        ...(normalized.relatedRoles || []),
        ...additionalRelated,
      ];

      if (additionalRelated.length > 0) {
        logs.push({ field: "relatedRoles", category, applied: true });
        console.log(
          `[ROLE_INSIGHTS_DATA][NORMALIZED][relatedRoles][${category}]`,
          `added ${additionalRelated.length} roles with matchScores, total=${normalized.relatedRoles.length}`,
          `scores=${additionalRelated.map(r => `${r.slug}:${r.matchScore}`).join(", ")}`,
        );
      }
    }
  }

  // 4) Normalize Metrics (activeRoles, trendLabel, jobsLast30d)
  const marketTrend = CATEGORY_MARKET_TRENDS[category];
  if (marketTrend) {
    let metricsUpdated = false;
    
    if (normalized.metrics.activeRoles === null || normalized.metrics.activeRoles === undefined || normalized.metrics.activeRoles === 0) {
      normalized.metrics.activeRoles = marketTrend.activeRolesEstimate;
      metricsUpdated = true;
    }
    
    if (!normalized.metrics.trendLabel) {
      normalized.metrics.trendLabel = marketTrend.trendLabel;
      metricsUpdated = true;
    }
    
    if (normalized.metrics.jobsLast30d === null || normalized.metrics.jobsLast30d === undefined || normalized.metrics.jobsLast30d === 0) {
      normalized.metrics.jobsLast30d = marketTrend.jobsLast30dEstimate;
      metricsUpdated = true;
    }
    
    if (metricsUpdated) {
      logs.push({ field: "metrics", category, applied: true });
      console.log(
        `[ROLE_INSIGHTS_DATA][NORMALIZED][metrics][${category}]`,
        `activeRoles=${normalized.metrics.activeRoles}, trendLabel=${normalized.metrics.trendLabel}, jobsLast30d=${normalized.metrics.jobsLast30d}`,
      );
    }
  }

  // 5) Normalize Quick Facts (activeRoles, seniority)
  if (normalized.quickFacts.activeRoles === null || normalized.quickFacts.activeRoles === undefined || normalized.quickFacts.activeRoles === 0) {
    normalized.quickFacts.activeRoles = normalized.metrics.activeRoles ?? marketTrend?.activeRolesEstimate ?? 0;
    logs.push({ field: "quickFacts.activeRoles", category, applied: true });
    console.log(
      `[ROLE_INSIGHTS_DATA][NORMALIZED][quickFacts.activeRoles][${category}]`,
      `value=${normalized.quickFacts.activeRoles}`,
    );
  }

  if (!normalized.quickFacts.seniority || normalized.quickFacts.seniority === "Mid") {
    // Default to "Mid" if not set or still default
    normalized.quickFacts.seniority = normalized.quickFacts.seniority || "Mid";
  }

  if (!normalized.quickFacts.remoteStatus) {
    normalized.quickFacts.remoteStatus = "Fully Remote";
  }

  return { normalized, logs };
}

