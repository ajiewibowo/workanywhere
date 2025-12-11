import { getMarketInsights } from "../utils/get-market-insights";
import { ProgrammaticRoleSlug } from "../types";
import { rolesConfig } from "../data/roles.config";

interface MarketInsightsBlockProps {
  roleSlug: ProgrammaticRoleSlug;
}

/**
 * Market Insights Block v1 - Real-time market data
 * Shows active job count, top hiring companies, and dominant tech stack
 * Server component - reads from live jobs data
 */
export async function RoleMarketInsightsBlock({
  roleSlug,
}: MarketInsightsBlockProps) {
  const insights = await getMarketInsights(roleSlug);

  // PHASE 32: Editorial fallback when no metrics
  const extended = rolesConfig[roleSlug];
  const noMetrics = insights.count === 0;

  if (noMetrics && extended?.market_insights) {
    const { demand_level, trend, hiring_countries, ai_impact } = extended.market_insights;

    return (
      <section className="rounded-2xl bg-wa-surface-1 border border-wa-subtle shadow-sm p-4 sm:p-6 transition-all duration-200">
        <h2 className="text-base font-semibold mb-4 text-wa-primary">
          Market Insights
        </h2>

        {/* Demand Level Badge */}
        <div className="mb-4">
          <span className="inline-flex items-center px-2.5 py-1 rounded-md text-[11px] font-semibold bg-slate-100 text-slate-700 dark:bg-slate-800/80 dark:text-slate-300">
            Demand: {demand_level.charAt(0).toUpperCase() + demand_level.slice(1)}
          </span>
        </div>

        {/* Trend */}
        <div className="mb-4">
          <p className="text-sm text-wa-secondary leading-relaxed">
            {trend}
          </p>
        </div>

        {/* Hiring Countries */}
        {hiring_countries?.length > 0 && (
          <div className="mb-4">
            <div className="text-sm text-wa-muted mb-1">Hiring hotspots:</div>
            <p className="text-sm text-wa-secondary">
              {hiring_countries.join(", ")}
            </p>
          </div>
        )}

        {/* AI Impact */}
        {ai_impact && (
          <div>
            <div className="text-sm text-wa-muted mb-1">AI Impact:</div>
            <p className="text-sm text-wa-secondary leading-relaxed">
              {ai_impact}
            </p>
          </div>
        )}
      </section>
    );
  }

  // Empty state - no market data available (and no editorial fallback)
  if (noMetrics) {
    return (
      <section className="rounded-2xl bg-wa-surface-1 border border-wa-subtle shadow-sm p-4 sm:p-6 transition-all duration-200">
        <h2 className="text-base font-semibold mb-4 text-wa-primary">
          Market Insights
        </h2>
        <p className="text-sm text-wa-muted">
          No active job market data for this role right now.
        </p>
      </section>
    );
  }

  return (
    <section className="rounded-2xl bg-wa-surface-1 border border-wa-subtle shadow-sm p-4 sm:p-6 transition-all duration-200">
      <h2 className="text-base font-semibold mb-4 text-wa-primary">
        Market Insights
      </h2>

      {/* Active Jobs Count */}
      <div className="mb-5">
        <div className="text-sm text-wa-muted mb-1">
          Active Opportunities
        </div>
        <div className="text-3xl font-bold text-wa-primary">
          {insights.count.toLocaleString()}
        </div>
        <div className="text-sm text-wa-muted mt-1">
          open roles hiring now
        </div>
      </div>

      {/* Top Hiring Companies */}
      {insights.topCompanies.length > 0 && (
        <div className="mb-5">
          <div className="text-sm text-wa-muted mb-2">
            Top Hiring Companies
          </div>
          <div className="text-sm text-wa-secondary">
            {insights.topCompanies.map((company, index) => (
              <span key={company.id}>
                {company.name}
                {index < insights.topCompanies.length - 1 && ", "}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Top Tech Stack */}
      {insights.topTech.length > 0 && (
        <div>
          <div className="text-sm text-wa-muted mb-2">
            Dominant Tech Stack
          </div>
          <div className="flex flex-wrap gap-1.5 mt-3">
            {insights.topTech.map((tech, index) => (
              <span
                key={index}
                className="inline-flex items-center px-2.5 py-1 rounded-md text-[11px] font-medium bg-wa-surface-2 text-wa-secondary border border-wa-subtle"
              >
                {tech}
              </span>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
