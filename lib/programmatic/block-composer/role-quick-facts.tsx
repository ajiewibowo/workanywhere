import { getRoleQuickFacts } from "../data/get-role-quick-facts";
import { ProgrammaticRoleSlug } from "../types";

interface RoleQuickFactsBlockProps {
  roleSlug: ProgrammaticRoleSlug;
}

/**
 * Quick Facts Block v1 - Data-driven role summary
 * Shows 5-7 key facts: salary, active jobs, trend, tech, level, remote status
 * Server component - aggregates data from multiple sources
 */
export async function RoleQuickFactsBlock({
  roleSlug,
}: RoleQuickFactsBlockProps) {
  const facts = await getRoleQuickFacts(roleSlug);

  // Count how many facts we have
  const factCount = [
    facts.salaryRange,
    facts.activeOpportunities,
    facts.marketTrend,
    facts.dominantTechStack,
    facts.remoteFriendliness,
    facts.levelSummary,
    facts.demandSummary,
  ].filter(Boolean).length;

  // If no facts available, show minimal fallback
  if (factCount === 0) {
    return (
      <section className="mb-8">
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm p-5 sm:p-6 dark:border-slate-800/60 dark:bg-slate-900/40 dark:shadow-sm">
          <h2 className="text-xs font-semibold tracking-wide text-slate-500 dark:text-slate-400 uppercase mb-3">
            Quick Facts
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Quick facts are not available for this role yet.
          </p>
        </div>
      </section>
    );
  }

  return (
    <section className="mb-8">
      <div className="rounded-2xl border border-emerald-500/25 bg-emerald-50 shadow-sm p-5 sm:p-6 dark:border-emerald-500/25 dark:bg-gradient-to-b dark:from-emerald-950/70 dark:to-slate-950/80 dark:shadow-sm">
        <h2 className="text-xs font-semibold tracking-wide text-slate-500 dark:text-slate-400 uppercase mb-3">
          Quick Facts
        </h2>

        <div className="space-y-3">
          {/* Salary Range */}
          {facts.salaryRange && (
            <div className="flex items-start gap-3">
              <div className="flex-shrink-0 mt-0.5">
                <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-emerald-100 dark:bg-emerald-900/50 text-emerald-600 dark:text-emerald-400 text-xs font-semibold">
                  $
                </span>
              </div>
              <div className="flex-1 min-w-0">
                <span className="text-sm font-medium text-slate-900 dark:text-slate-50">
                  Salary range:{" "}
                </span>
                <span className="text-sm text-slate-700 dark:text-slate-300">
                  {facts.salaryRange}
                </span>
              </div>
            </div>
          )}

          {/* Active Opportunities */}
          {facts.activeOpportunities !== undefined && (
            <div className="flex items-start gap-3">
              <div className="flex-shrink-0 mt-0.5">
                <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-emerald-100 dark:bg-emerald-900/50 text-emerald-600 dark:text-emerald-400 text-xs font-semibold">
                  #
                </span>
              </div>
              <div className="flex-1 min-w-0">
                <span className="text-sm font-medium text-slate-900 dark:text-slate-50">
                  Active remote roles:{" "}
                </span>
                <span className="text-sm text-slate-700 dark:text-slate-300">
                  {facts.activeOpportunities.toLocaleString()}
                  {facts.demandSummary && ` (${facts.demandSummary.toLowerCase()})`}
                </span>
              </div>
            </div>
          )}

          {/* Market Trend */}
          {facts.marketTrend && facts.marketTrend !== "unknown" && (
            <div className="flex items-start gap-3">
              <div className="flex-shrink-0 mt-0.5">
                <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-emerald-100 dark:bg-emerald-900/50 text-emerald-600 dark:text-emerald-400 text-xs font-semibold">
                  {facts.marketTrend === "up" && "↑"}
                  {facts.marketTrend === "down" && "↓"}
                  {facts.marketTrend === "flat" && "→"}
                </span>
              </div>
              <div className="flex-1 min-w-0">
                <span className="text-sm font-medium text-slate-900 dark:text-slate-50">
                  Market trend:{" "}
                </span>
                <span className="text-sm text-slate-700 dark:text-slate-300">
                  {facts.marketTrend === "up" && "Trending up"}
                  {facts.marketTrend === "down" && "Trending down"}
                  {facts.marketTrend === "flat" && "Stable"}
                  {" (last 30 days)"}
                </span>
              </div>
            </div>
          )}

          {/* Core Tech Stack */}
          {facts.dominantTechStack && facts.dominantTechStack.length > 0 && (
            <div className="flex items-start gap-3">
              <div className="flex-shrink-0 mt-0.5">
                <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-emerald-100 dark:bg-emerald-900/50 text-emerald-600 dark:text-emerald-400 text-xs font-semibold">
                  {}
                </span>
              </div>
              <div className="flex-1 min-w-0">
                <span className="text-sm font-medium text-slate-900 dark:text-slate-50">
                  Core tech:{" "}
                </span>
                <span className="text-sm text-slate-700 dark:text-slate-300">
                  {facts.dominantTechStack.join(" · ")}
                </span>
              </div>
            </div>
          )}

          {/* Level & Remote Status */}
          {(facts.levelSummary || facts.remoteFriendliness) && (
            <div className="flex items-start gap-3">
              <div className="flex-shrink-0 mt-0.5">
                <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-emerald-100 dark:bg-emerald-900/50 text-emerald-600 dark:text-emerald-400 text-xs font-semibold">
                  ✓
                </span>
              </div>
              <div className="flex-1 min-w-0">
                <span className="text-sm text-slate-700 dark:text-slate-300">
                  {facts.remoteFriendliness}
                  {facts.levelSummary && facts.remoteFriendliness && ", "}
                  {facts.levelSummary && facts.levelSummary.toLowerCase()}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
