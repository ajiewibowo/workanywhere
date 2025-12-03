import { getRoleSalary } from "./salary-static";
import { getMarketInsights } from "../utils/get-market-insights";
import { getRoleTrend } from "../utils/get-role-trend";
import { ProgrammaticRoleSlug } from "../types";

export type RoleQuickFacts = {
  salaryRange?: string;
  activeOpportunities?: number;
  marketTrend?: "up" | "down" | "flat" | "unknown";
  dominantTechStack?: string[];
  remoteFriendliness?: string;
  levelSummary?: string;
  demandSummary?: string;
};

/**
 * Get quick facts summary for a programmatic role
 * Aggregates salary, market insights, trends, and metadata
 * Server-only utility
 */
export async function getRoleQuickFacts(
  roleSlug: string
): Promise<RoleQuickFacts> {
  const facts: RoleQuickFacts = {};

  try {
    // 1. Get salary range
    const salaryData = getRoleSalary(roleSlug);
    if (salaryData) {
      const { min, max, currency, region } = salaryData;
      const minFormatted = new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: currency,
        maximumFractionDigits: 0,
      }).format(min);
      const maxFormatted = new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: currency,
        maximumFractionDigits: 0,
      }).format(max);
      facts.salaryRange = `${minFormatted} – ${maxFormatted} (${currency}, ${region.toLowerCase()})`;
    }

    // 2. Get market insights (active jobs, top tech)
    const marketInsights = await getMarketInsights(
      roleSlug as ProgrammaticRoleSlug
    );
    if (marketInsights.count > 0) {
      facts.activeOpportunities = marketInsights.count;

      // Get top 4 tech skills
      if (marketInsights.topTech.length > 0) {
        facts.dominantTechStack = marketInsights.topTech.slice(0, 4);
      }
    }

    // 3. Get job trend (up/down/flat)
    const trendData = await getRoleTrend(roleSlug as ProgrammaticRoleSlug);
    if (trendData.trendDirection) {
      facts.marketTrend = trendData.trendDirection;
    }

    // 4. Remote-friendliness (all roles are remote-friendly by default)
    facts.remoteFriendliness = "Remote-friendly";

    // 5. Level summary (inferred from role type and salary range)
    if (salaryData) {
      if (salaryData.min >= 80000) {
        facts.levelSummary = "Mid–Senior level";
      } else if (salaryData.min >= 50000) {
        facts.levelSummary = "Mid level";
      } else {
        facts.levelSummary = "Entry–Mid level";
      }
    }

    // 6. Demand summary (optional, based on active opportunities)
    if (facts.activeOpportunities) {
      if (facts.activeOpportunities >= 100) {
        facts.demandSummary = "High demand";
      } else if (facts.activeOpportunities >= 50) {
        facts.demandSummary = "Moderate demand";
      }
    }

    return facts;
  } catch (error) {
    console.error(`[getRoleQuickFacts] Error for ${roleSlug}:`, error);
    return facts;
  }
}
