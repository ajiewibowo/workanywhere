import { getMarketInsights } from "../utils/get-market-insights";
import { ProgrammaticRoleSlug } from "../types";
import { rolesConfig } from "../data/roles.config";
import { CANONICAL_ROLE_SLUG_SET } from "../data/roles.config";

interface MarketInsightsBlockProps {
  roleSlug: ProgrammaticRoleSlug;
  /**
   * Optional metrics from ROLE_INSIGHTS_DATA (normalized)
   * Used as primary data source when available
   */
  metrics?: {
    activeRoles?: number | null;
    jobsLast30d?: number | null;
    trendLabel?: string | null;
    dominantTech?: string[];
  } | null;
}

/**
 * Market Insights Block v1 - Real-time market data
 * Shows active job count, top hiring companies, and dominant tech stack
 * Server component - reads from live jobs data
 * 
 * STEP 5: Prefers ROLE_INSIGHTS_DATA.metrics as primary source
 */
export async function RoleMarketInsightsBlock({
  roleSlug,
  metrics,
}: MarketInsightsBlockProps) {
  const insights = await getMarketInsights(roleSlug);

  // STEP 4A: Canonical guard - always render for canonical roles
  const isCanonical = CANONICAL_ROLE_SLUG_SET.has(roleSlug);
  
  // STEP 5: Use ROLE_INSIGHTS_DATA.metrics as primary source if available
  const activeRoles = metrics?.activeRoles ?? insights.count;
  const jobsLast30d = metrics?.jobsLast30d ?? null;
  const trendLabel = metrics?.trendLabel ?? null;
  const dominantTech = metrics?.dominantTech ?? insights.topTech;
  
  // PHASE 32: Editorial fallback when no metrics
  const extended = rolesConfig[roleSlug];
  const noMetrics = activeRoles === 0 || activeRoles === null;

  if (noMetrics && extended?.market_insights) {
    const { demand_level, trend, hiring_countries, ai_impact } = extended.market_insights;

    return (
      <section className="rounded-2xl bg-wa-surface-1 border border-wa-subtle shadow-sm p-4 sm:p-6 transition-all duration-200">
        <h2 className="text-base font-semibold mb-4 text-wa-primary">
          Hiring Market Signals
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

  // STEP 4B: Safe empty state for canonical roles
  // Always render for canonical roles, even when no metrics
  if (noMetrics && isCanonical) {
    return (
      <section className="rounded-2xl bg-wa-surface-1 border border-wa-subtle shadow-sm p-4 sm:p-6 transition-all duration-200">
        <h2 className="text-base font-semibold mb-4 text-wa-primary">
          Market Insights
        </h2>
        <p className="text-sm text-wa-muted mb-2">
          Data is stabilizing
        </p>
        <p className="text-sm text-wa-secondary leading-relaxed">
          Hiring activity fluctuates as companies update their remote job postings. Roles are updated daily.
        </p>
      </section>
    );
  }

  // Non-canonical roles: skip empty state (legacy behavior)
  if (noMetrics) {
    return null;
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
          {activeRoles.toLocaleString()}
        </div>
        <div className="text-sm text-wa-muted mt-1">
          open roles hiring now
        </div>
      </div>

      {/* Jobs Last 30 Days (if available from metrics) */}
      {jobsLast30d !== null && jobsLast30d > 0 && (
        <div className="mb-5">
          <div className="text-sm text-wa-muted mb-1">
            Added Last 30 Days
          </div>
          <div className="text-lg font-semibold text-wa-primary">
            {jobsLast30d.toLocaleString()}
          </div>
        </div>
      )}

      {/* Trend Label (if available from metrics) */}
      {trendLabel && (
        <div className="mb-5">
          <div className="text-sm text-wa-muted mb-1">
            Market Trend
          </div>
          <div className="text-sm font-medium text-wa-secondary">
            {trendLabel}
          </div>
        </div>
      )}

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
      {dominantTech.length > 0 && (
        <div>
          <div className="text-sm text-wa-muted mb-2">
            Dominant Tech Stack
          </div>
          <div className="flex flex-wrap gap-1.5 mt-3">
            {dominantTech.map((tech, index) => (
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
