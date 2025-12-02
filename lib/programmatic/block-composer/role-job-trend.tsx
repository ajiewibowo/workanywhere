import { getRoleTrend } from "../utils/get-role-trend";
import { ProgrammaticRoleSlug } from "../types";

interface RoleJobTrendBlockProps {
  roleSlug: ProgrammaticRoleSlug;
}

/**
 * Job Trends Block v1 - 30-day trend with sparkline chart
 * Shows total job count, trend direction, and minimalistic sparkline
 * Server component - no client-side logic
 */
export async function RoleJobTrendBlock({ roleSlug }: RoleJobTrendBlockProps) {
  const trendData = await getRoleTrend(roleSlug);

  // Fallback if not enough historical data
  if (trendData.points.length < 5) {
    return (
      <section className="mb-8">
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm p-5 sm:p-6 dark:border-slate-800/60 dark:bg-slate-900/40 dark:shadow-sm">
          <h2 className="text-xs font-semibold tracking-wide text-slate-500 dark:text-slate-400 uppercase mb-3">
            Job Trends
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Not enough historical data to show trends for this role yet.
          </p>
        </div>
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

  // Determine trend styling
  const trendConfig = {
    up: {
      label: "Trending Up",
      color: "text-emerald-500",
      bgColor: "bg-emerald-100 dark:bg-emerald-900/30",
      borderColor: "border-emerald-200 dark:border-emerald-800",
    },
    down: {
      label: "Trending Down",
      color: "text-rose-500",
      bgColor: "bg-rose-100 dark:bg-rose-900/30",
      borderColor: "border-rose-200 dark:border-rose-800",
    },
    flat: {
      label: "Stable",
      color: "text-slate-400",
      bgColor: "bg-slate-100 dark:bg-slate-800/30",
      borderColor: "border-slate-200 dark:border-slate-700",
    },
  };

  const trend = trendConfig[trendData.trendDirection];

  return (
    <section className="mb-8">
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm p-5 sm:p-6 dark:border-slate-800/60 dark:bg-slate-900/40 dark:shadow-sm">
        <h2 className="text-xs font-semibold tracking-wide text-slate-500 dark:text-slate-400 uppercase mb-3">
          Job Trends (Last 30 Days)
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-400 mb-5">
          Historical demand signals for this role.
        </p>

        {/* Stats Row */}
        <div className="flex items-center gap-4 mb-4">
          {/* Total Jobs */}
          <div>
            <div className="text-3xl font-bold text-slate-900 dark:text-slate-50">
              {trendData.total30d.toLocaleString()}
            </div>
            <div className="text-sm text-slate-600 dark:text-slate-400">
              roles added
            </div>
          </div>

          {/* Trend Direction Badge */}
          <div
            className={`inline-flex items-center px-3 py-1.5 rounded-md text-sm font-medium ${trend.bgColor} ${trend.color} border ${trend.borderColor}`}
          >
            {trend.label}
          </div>
        </div>

        {/* Sparkline Chart */}
        <div className="w-full overflow-hidden">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="w-full h-12 text-slate-900 dark:text-slate-50"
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
      </div>
    </section>
  );
}
