// lib/roles/build-quick-facts.ts

import { RoleInsightsData } from "./get-role-insights-data";

export type QuickFactItem = {
  id: string;
  label: string;
  value: string;
  tag?: string; // e.g. High demand / Trending up
};

export function buildQuickFacts(insights: RoleInsightsData): QuickFactItem[] {
  if (!insights || !insights.metrics) return [];

  const { metrics, salary, quickFacts } = insights;

  const facts: QuickFactItem[] = [];

  // ---- 1) Salary (range atau typical) ----
  const low = salary?.low;
  const high = salary?.high;

  if (low && high) {
    const isSinglePoint = low === high;

    console.log("[DEBUG_QF_SALARY]", insights.slug, {
      salary,
      isSinglePoint,
    });

    facts.push({
      id: "salaryRange",
      label: isSinglePoint ? "Typical salary" : "Salary range",
      value: isSinglePoint
        ? `$${low.toLocaleString()} (USD, global remote)`
        : `$${low.toLocaleString()} – $${high.toLocaleString()} (USD, global remote)`,
    });
  }

  // ---- 2) Active Roles ----
  if (metrics.activeRoles !== undefined && metrics.activeRoles !== null) {
    const tag =
      metrics.activeRoles > 500
        ? "High demand"
        : metrics.activeRoles > 150
        ? "Moderate"
        : "Niche";

    facts.push({
      id: "activeRoles",
      label: "Active remote roles",
      value: `${metrics.activeRoles} open roles`,
      tag,
    });
  }

  // ---- 3) Market Trend (Positive) ----
  let trendValue = "Steady demand";

  if (metrics.trendLabel) {
    const raw = metrics.trendLabel.toLowerCase();

    if (raw.includes("up")) {
      trendValue = "Growing demand";
    } else if (raw.includes("flat")) {
      trendValue = "Consistent hiring";
    }
  }

  facts.push({
    id: "marketTrend",
    label: "Market trend",
    value: trendValue,
  });

  // ---- 4) Core Tech / Dominant Tech ----
  if (quickFacts?.dominantTech && quickFacts.dominantTech.length > 0) {
    facts.push({
      id: "dominantTech",
      label: "Core tech",
      value: quickFacts.dominantTech.join(" · "),
    });
  }

  // ---- 5) Remote Work ----
  if (quickFacts?.remoteStatus) {
    facts.push({
      id: "remoteStatus",
      label: "Remote work",
      value: quickFacts.remoteStatus,
    });
  }

  // ---- 6) Seniority ----
  if (quickFacts?.seniority) {
    facts.push({
      id: "seniority",
      label: "Seniority level",
      value: quickFacts.seniority,
    });
  }

  return facts;
}
