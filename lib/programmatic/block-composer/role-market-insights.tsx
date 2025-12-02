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
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm p-5 sm:p-6 dark:border-slate-800/60 dark:bg-slate-900/40 dark:shadow-sm">
          <h2 className="text-xs font-semibold tracking-wide text-slate-500 dark:text-slate-400 uppercase mb-3">
            Market Insights
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            No active job market data for this role right now.
          </p>
        </div>
      </section>
    );
  }

  return (
    <section className="mb-8">
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm p-5 sm:p-6 dark:border-slate-800/60 dark:bg-slate-900/40 dark:shadow-sm">
        <h2 className="text-xs font-semibold tracking-wide text-slate-500 dark:text-slate-400 uppercase mb-3">
          Market Insights
        </h2>

        {/* Active Jobs Count */}
        <div className="mb-5">
          <div className="text-sm font-medium text-slate-600 dark:text-slate-400 mb-1">
            Active Opportunities
          </div>
          <div className="text-3xl font-bold text-slate-900 dark:text-slate-50">
            {insights.count.toLocaleString()}
          </div>
          <div className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            open roles hiring now
          </div>
        </div>

        {/* Top Hiring Companies */}
        {insights.topCompanies.length > 0 && (
          <div className="mb-5">
            <div className="text-sm font-medium text-slate-600 dark:text-slate-400 mb-2">
              Top Hiring Companies
            </div>
            <div className="text-base text-slate-900 dark:text-slate-50">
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
            <div className="text-sm font-medium text-slate-600 dark:text-slate-400 mb-2">
              Dominant Tech Stack
            </div>
            <div className="flex flex-wrap gap-2">
              {insights.topTech.map((tech, index) => (
                <span
                  key={index}
                  className="inline-flex items-center px-3 py-1.5 rounded-md text-sm font-medium bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-200 border border-blue-200 dark:border-blue-800"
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
