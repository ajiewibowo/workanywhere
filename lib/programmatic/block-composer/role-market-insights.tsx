import { getMarketInsights } from "../utils/get-market-insights";
import { ProgrammaticRoleSlug } from "../types";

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

  // Empty state - no market data available
  if (insights.count === 0) {
    return (
      <section className="mb-8">
        <div className="rounded-2xl border border-subtle bg-card dark:bg-card shadow-sm p-4 sm:p-6 dark:shadow-sm">
          <h2 className="text-xl font-semibold mb-4">
            Market Insights
          </h2>
          <p className="body-sm text-muted">
            No active job market data for this role right now.
          </p>
        </div>
      </section>
    );
  }

  return (
    <section className="mb-8">
      <div className="rounded-2xl border border-subtle bg-card dark:bg-card shadow-sm p-4 sm:p-6 dark:shadow-sm">
        <h2 className="text-xl font-semibold mb-4">
          Market Insights
        </h2>

        {/* Active Jobs Count */}
        <div className="mb-5">
          <div className="body-sm text-muted mb-1">
            Active Opportunities
          </div>
          <div className="h2">
            {insights.count.toLocaleString()}
          </div>
          <div className="body-sm text-muted mt-1">
            open roles hiring now
          </div>
        </div>

        {/* Top Hiring Companies */}
        {insights.topCompanies.length > 0 && (
          <div className="mb-5">
            <div className="body-sm text-muted mb-2">
              Top Hiring Companies
            </div>
            <div className="body-md text-primary">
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
            <div className="body-sm text-muted mb-2">
              Dominant Tech Stack
            </div>
            <div className="flex flex-wrap gap-1.5 mt-3">
              {insights.topTech.map((tech, index) => (
                <span
                  key={index}
                  className="inline-flex items-center px-2.5 py-1 rounded-md text-[11px] font-medium bg-slate-100 text-slate-700 dark:bg-slate-800/80 dark:text-slate-300"
                >
                  {tech}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
