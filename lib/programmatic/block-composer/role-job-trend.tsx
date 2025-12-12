import { getRoleTrend } from "../utils/get-role-trend";
import { ProgrammaticRoleSlug } from "../types";
import { rolesConfig } from "../data/roles.config";

interface RoleJobTrendBlockProps {
  roleSlug: ProgrammaticRoleSlug;
}

/**
 * Maps trend direction to positive, user-friendly messaging
 */
function mapTrendToPositive(direction: "up" | "down" | "flat") {
  if (direction === "up") {
    return { text: "Growing demand", tag: "Rising" };
  }
  if (direction === "down") {
    return { text: "Steady demand", tag: "Stable" };
  }
  // flat
  return { text: "Consistent hiring", tag: "Stable" };
}

/**
 * Job Trends Block v1 - 30-day trend with sparkline chart
 * Shows total job count, trend direction, and minimalistic sparkline
 * Server component - no client-side logic
 */
export async function RoleJobTrendBlock({ roleSlug }: RoleJobTrendBlockProps) {
  const trendData = await getRoleTrend(roleSlug);

  // PHASE 32: Editorial fallback when no metrics
  const extended = rolesConfig[roleSlug];
  const noMetrics = trendData.points.length < 5;

  if (noMetrics && extended?.market_insights?.trend) {
    return (
      <section className="rounded-2xl bg-wa-surface-1 border border-wa-subtle shadow-sm p-4 sm:p-6 transition-all duration-200">
        <h2 className="text-base font-semibold mb-3 text-wa-primary">
          Job Trends
        </h2>
        <p className="text-sm text-wa-secondary leading-relaxed">
          {extended.market_insights.trend}
        </p>
      </section>
    );
  }

  // Fallback if not enough historical data (and no editorial fallback)
  if (noMetrics) {
    return (
      <section className="rounded-2xl bg-wa-surface-1 border border-wa-subtle shadow-sm p-4 sm:p-6 transition-all duration-200">
        <h2 className="text-base font-semibold mb-3 text-wa-primary">
          Job Trends
        </h2>
        <p className="text-sm text-wa-muted">
          Not enough historical data to show trends for this role yet.
        </p>
      </section>
    );
  }

  // Generate sparkline SVG coordinates
  const width = 300;
  const height = 50;
  const padding = 5;

  const maxCount = Math.max(...trendData.points.map((p) => p.count), 1);
  const minCount = Math.min(...trendData.points.map((p) => p.count));

  // Calculate points for polyline
  const xStep = (width - padding * 2) / (trendData.points.length - 1);
  const points = trendData.points
    .map((point, index) => {
      const x = padding + index * xStep;
      // Invert y-axis (SVG y increases downward)
      const y =
        height -
        padding -
        ((point.count - minCount) / (maxCount - minCount || 1)) * (height - padding * 2);
      return `${x.toFixed(2)},${y.toFixed(2)}`;
    })
    .join(" ");

  // Map trend to positive messaging
  const { text: trendText, tag: trendTag } = mapTrendToPositive(trendData.trendDirection);

  // Determine badge styling based on trend direction
  const chipClass = trendData.trendDirection === "up"
    ? "inline-flex items-center px-2.5 py-1 rounded-md text-[11px] font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300"
    : "inline-flex items-center px-2.5 py-1 rounded-md text-[11px] font-semibold bg-slate-100 text-slate-700 dark:bg-slate-800/80 dark:text-slate-300";

  return (
    <section className="rounded-2xl bg-wa-surface-1 border border-wa-subtle shadow-sm p-4 sm:p-6 transition-all duration-200">
      <h2 className="text-base font-semibold mb-3 text-wa-primary">
        Job Trends (Last 30 Days)
      </h2>
      <p className="text-sm text-wa-muted mb-5">
        {trendText}
      </p>

      {/* Stats Row */}
      <div className="flex items-center gap-4 mb-4">
        {/* Total Jobs */}
        <div>
          <div className="text-3xl font-bold text-wa-primary">
            {trendData.total30d.toLocaleString()}
          </div>
          <div className="text-sm text-wa-muted">
            roles added
          </div>
        </div>

        {/* Trend Direction Badge */}
        <div className={chipClass}>
          {trendTag}
        </div>
      </div>

      {/* Sparkline Chart */}
      <div className="w-full overflow-hidden">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-12 text-wa-muted"
          preserveAspectRatio="none"
        >
          <polyline
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={points}
          />
        </svg>
      </div>
    </section>
  );
}
