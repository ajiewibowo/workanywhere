import { getRoleTrend } from "../utils/get-role-trend";
import { ProgrammaticRoleSlug } from "../types";
import { rolesConfig } from "../data/roles.config";
import { CANONICAL_ROLE_SLUG_SET } from "../data/roles.config";

interface RoleJobTrendBlockProps {
  roleSlug: ProgrammaticRoleSlug;
  /**
   * Optional metrics from ROLE_INSIGHTS_DATA (normalized)
   * Used as primary data source when available
   */
  metrics?: {
    activeRoles?: number | null;
    jobsLast30d?: number | null;
    trendLabel?: string | null;
  } | null;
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
export async function RoleJobTrendBlock({ roleSlug, metrics }: RoleJobTrendBlockProps) {
  const trendData = await getRoleTrend(roleSlug);

  // STEP 4A: Canonical guard - always render for canonical roles
  const isCanonical = CANONICAL_ROLE_SLUG_SET.has(roleSlug);

  // STEP 5: Use ROLE_INSIGHTS_DATA.metrics as primary source if available
  const jobsLast30d = metrics?.jobsLast30d ?? trendData.total30d;
  const trendLabel = metrics?.trendLabel ?? null;
  const hasMetricsData = jobsLast30d !== null && jobsLast30d > 0;

  // PHASE 32: Editorial fallback when no metrics
  const extended = rolesConfig[roleSlug];
  const noMetrics = trendData.points.length < 5 && !hasMetricsData;

  if (noMetrics && extended?.market_insights?.trend) {
    return (
      <section className="rounded-2xl bg-wa-surface-1 border border-wa-subtle shadow-sm p-4 sm:p-6 transition-all duration-200">
        <h2 className="text-base font-semibold mb-3 text-wa-primary">
          Job Trends (Last 30 Days)
        </h2>
        <p className="text-sm text-wa-secondary leading-relaxed">
          {extended.market_insights.trend}
        </p>
      </section>
    );
  }

  // STEP 5: Use metrics data if available (even if trendData is empty)
  if (hasMetricsData && isCanonical) {
    // Map trendLabel to trend direction for display
    let trendDirection: "up" | "down" | "flat" = "flat";
    if (trendLabel) {
      const labelLower = trendLabel.toLowerCase();
      if (labelLower.includes("growing") || labelLower.includes("trending up") || labelLower.includes("rising")) {
        trendDirection = "up";
      } else if (labelLower.includes("declining") || labelLower.includes("down")) {
        trendDirection = "down";
      }
    }

    const { text: trendText, tag: trendTag } = mapTrendToPositive(trendDirection);
    const chipClass = trendDirection === "up"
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
        <div className="flex items-center gap-4">
          {/* Total Jobs */}
          <div>
            <div className="text-3xl font-bold text-wa-primary">
              {jobsLast30d.toLocaleString()}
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
      </section>
    );
  }

  // STEP 4B: Safe empty state for canonical roles
  // Always render for canonical roles, even when no metrics
  if (noMetrics && isCanonical) {
    return (
      <section className="rounded-2xl bg-wa-surface-1 border border-wa-subtle shadow-sm p-4 sm:p-6 transition-all duration-200">
        <h2 className="text-base font-semibold mb-3 text-wa-primary">
          Job Trends (Last 30 Days)
        </h2>
        <p className="text-sm text-wa-muted mb-2">
          Hiring activity fluctuates
        </p>
        <p className="text-sm text-wa-secondary leading-relaxed">
          Roles updated daily. Historical trend data is being collected.
        </p>
      </section>
    );
  }

  // Non-canonical roles: show fallback message (legacy behavior)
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
