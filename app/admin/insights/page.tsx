import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/app/components/ui/card";
import { Badge } from "@/app/components/ui/badge";
import { isAdmin } from "@/lib/auth/isAdmin";
import { redirect } from "next/navigation";
import Link from "next/link";
import {
  getPlausibleInsightsSummary,
  getPlausibleInsightsTimeseries,
  type PlausiblePeriod,
} from "@/lib/analytics/plausible";
import { formatNumber, formatPercentage } from "@/lib/formatters";
import { VisitorsTimeseriesChart } from "@/components/admin/insights/VisitorsTimeseriesChart";
import { JobClicksTimeseriesChart } from "@/components/admin/insights/JobClicksTimeseriesChart";
import { AiReferralsBarChart } from "@/components/admin/insights/AiReferralsBarChart";
import { TopPagesBarChart } from "@/components/admin/insights/TopPagesBarChart";
import { getInsightsSummary } from "@/lib/analytics/insightsSummary";
import { generateInsightsNarrative } from "@/lib/analytics/insightsNarrator";

export const dynamic = "force-dynamic";

interface AdminInsightsPageProps {
  searchParams?: Promise<{
    period?: string;
  }>;
}

function getPageTypeBadgeVariant(
  type: "job" | "outbound" | "knowledge" | "other"
): "default" | "secondary" | "info" | "outline" {
  switch (type) {
    case "job":
      return "info";
    case "outbound":
      return "default";
    case "knowledge":
      return "secondary";
    default:
      return "outline";
  }
}

function getPageTypeLabel(type: "job" | "outbound" | "knowledge" | "other"): string {
  switch (type) {
    case "job":
      return "Job Detail";
    case "outbound":
      return "Outbound Apply";
    case "knowledge":
      return "KG / Guides";
    default:
      return "Other";
  }
}

function getAISourceBadgeVariant(source: string): "default" | "secondary" | "outline" {
  const normalized = source.toLowerCase();
  if (normalized.includes("chatgpt")) return "outline";
  if (normalized.includes("bing")) return "secondary";
  if (normalized.includes("perplexity")) return "default";
  return "outline";
}

function getPeriodLabel(period: PlausiblePeriod): string {
  switch (period) {
    case "24h":
      return "last 24 hours";
    case "7d":
      return "last 7 days";
    case "30d":
      return "last 30 days";
    default:
      return "last 7 days";
  }
}

export default async function AdminInsightsPage({
  searchParams,
}: AdminInsightsPageProps) {
  if (!(await isAdmin())) redirect("/admin/login");

  // Unwrap searchParams Promise
  const resolvedSearchParams = (await searchParams) ?? {};
  const rawPeriod = resolvedSearchParams.period;

  // Validate and determine active period
  const allowedPeriods: PlausiblePeriod[] = ["24h", "7d", "30d"];
  const activePeriod: PlausiblePeriod = allowedPeriods.includes(
    rawPeriod as PlausiblePeriod
  )
    ? (rawPeriod as PlausiblePeriod)
    : "7d";

  const rangeLabel = getPeriodLabel(activePeriod);

  let insightsData;
  let timeseriesData;
  let insightsSummary;
  let summaryText: string | null = null;
  let error: string | null = null;

  try {
    [insightsData, timeseriesData, insightsSummary] = await Promise.all([
      getPlausibleInsightsSummary(activePeriod),
      getPlausibleInsightsTimeseries(activePeriod),
      getInsightsSummary(activePeriod).catch((err) => {
        console.warn("Failed to load insights summary:", err);
        return null;
      }),
    ]);

    // Generate narrative if summary is available
    if (insightsSummary) {
      summaryText = generateInsightsNarrative(insightsSummary);
    }
  } catch (err) {
    error =
      err instanceof Error
        ? err.message
        : "Failed to load Plausible Insights. Please check PLAUSIBLE_API_BASE_URL / PLAUSIBLE_API_KEY.";
    // Initialize empty timeseries on error
    timeseriesData = {
      visitors: [],
      jobClicks: [],
    };
  }

  return (
    <main className="max-w-7xl mx-auto px-4 py-10 space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground mb-2">
            Plausible Insights Dashboard
          </h1>
          <p className="text-sm text-muted-foreground">
            Analytics overview for WorkAnywhere.pro ({rangeLabel.toLowerCase()})
          </p>
        </div>

        {/* Date Range Switcher */}
        <div className="inline-flex items-center gap-2 rounded-full bg-muted/40 px-1 py-1">
          {[
            { value: "24h", label: "24h" },
            { value: "7d", label: "7d" },
            { value: "30d", label: "30d" },
          ].map((option) => {
            const value = option.value as PlausiblePeriod;
            const isActive = activePeriod === value;

            const baseClasses =
              "inline-flex items-center justify-center rounded-full h-8 px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50";
            const activeClasses =
              "bg-primary text-primary-foreground hover:bg-primary/90";
            const inactiveClasses =
              "hover:bg-accent hover:text-accent-foreground text-muted-foreground";

            return (
              <Link
                key={value}
                href={`/admin/insights?period=${value}`}
                className={`${baseClasses} ${
                  isActive ? activeClasses : inactiveClasses
                }`}
              >
                {option.label}
              </Link>
            );
          })}
        </div>
      </div>

      {/* Error State */}
      {error && (
        <Card className="border-warning">
          <CardHeader>
            <CardTitle className="text-warning">Error Loading Insights</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">{error}</p>
          </CardContent>
        </Card>
      )}

      {/* AI Insights Summary Card */}
      {summaryText && (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>AI Insights Summary</CardTitle>
            <CardDescription>
              Automatic insights for {rangeLabel}.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm leading-relaxed whitespace-pre-line">
              {summaryText}
            </p>
          </CardContent>
        </Card>
      )}

      {/* Section A: Traffic & Job Click Summary */}
      {insightsData && (
        <>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">
                  Visitors ({rangeLabel})
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">
                  {formatNumber(insightsData.totals.visitors)}
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Unique visitors in the {rangeLabel.toLowerCase()}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">
                  Pageviews ({rangeLabel})
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">
                  {formatNumber(insightsData.totals.pageviews)}
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Total pageviews in the {rangeLabel.toLowerCase()}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">
                  Job Clicks ({rangeLabel})
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">
                  {formatNumber(insightsData.totals.jobClickUniques)}
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Unique job click conversions
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Job Click CTR</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">
                  {formatPercentage(insightsData.totals.jobClickCTR)}
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Job clicks / Total visitors
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Charts Section */}
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-2">
            <VisitorsTimeseriesChart
              data={timeseriesData.visitors}
              period={activePeriod}
            />
            <JobClicksTimeseriesChart
              data={timeseriesData.jobClicks}
              period={activePeriod}
            />
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            {insightsData.aiSources.length > 0 && (
              <AiReferralsBarChart data={insightsData.aiSources} />
            )}
            {insightsData.topPages.length > 0 && (
              <TopPagesBarChart pages={insightsData.topPages} />
            )}
          </div>

          {/* Section D: AI Referrals Highlight */}
          {insightsData.aiSources.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>AI Referrals</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="mb-4">
                  <div className="text-2xl font-bold">
                    {formatNumber(
                      insightsData.aiSources.reduce(
                        (sum, source) => sum + source.visitors,
                        0
                      )
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Total visitors from AI sources
                  </p>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-muted/50 border-b border-border">
                      <tr>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                          Source
                        </th>
                        <th className="px-4 py-3 text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                          Visitors
                        </th>
                        <th className="px-4 py-3 text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                          % of Total
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {insightsData.aiSources.map((source) => (
                        <tr
                          key={source.source}
                          className="hover:bg-muted/30 transition-colors"
                        >
                          <td className="px-4 py-3 text-sm">
                            <Badge variant={getAISourceBadgeVariant(source.source)}>
                              {source.source}
                            </Badge>
                          </td>
                          <td className="px-4 py-3 text-sm text-right font-medium text-foreground">
                            {formatNumber(source.visitors)}
                          </td>
                          <td className="px-4 py-3 text-sm text-right text-muted-foreground">
                            {source.percentage.toFixed(1)}%
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Section B: Top Sources */}
          {insightsData.topSources.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Top Sources ({rangeLabel})</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-muted/50 border-b border-border">
                      <tr>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                          Source
                        </th>
                        <th className="px-4 py-3 text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                          Visitors
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {insightsData.topSources.map((source) => (
                        <tr
                          key={source.source}
                          className="hover:bg-muted/30 transition-colors"
                        >
                          <td className="px-4 py-3 text-sm font-medium text-foreground">
                            {source.source === "Direct / None" ? (
                              <span className="text-muted-foreground">
                                {source.source}
                              </span>
                            ) : (
                              source.source
                            )}
                          </td>
                          <td className="px-4 py-3 text-sm text-right font-medium text-foreground">
                            {formatNumber(source.visitors)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Section C: Top Pages */}
          {insightsData.topPages.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Top Pages ({rangeLabel})</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-muted/50 border-b border-border">
                      <tr>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                          Path
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                          Type
                        </th>
                        <th className="px-4 py-3 text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                          Visitors
                        </th>
                        <th className="px-4 py-3 text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                          Pageviews
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {insightsData.topPages.map((page, idx) => (
                        <tr
                          key={`${page.path}-${idx}`}
                          className="hover:bg-muted/30 transition-colors"
                        >
                          <td className="px-4 py-3 text-sm font-medium text-foreground">
                            <code className="text-xs bg-muted px-2 py-1 rounded">
                              {page.path}
                            </code>
                          </td>
                          <td className="px-4 py-3 text-sm">
                            <Badge variant={getPageTypeBadgeVariant(page.type)}>
                              {getPageTypeLabel(page.type)}
                            </Badge>
                          </td>
                          <td className="px-4 py-3 text-sm text-right font-medium text-foreground">
                            {formatNumber(page.visitors)}
                          </td>
                          <td className="px-4 py-3 text-sm text-right text-muted-foreground">
                            {formatNumber(page.pageviews)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Section E: Quick Health Summary */}
          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-medium">Data Health</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Date Range:</span>
                  <span className="font-medium text-foreground">
                    {new Date(insightsData.range.from).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}{" "}
                    -{" "}
                    {new Date(insightsData.range.to).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Data Source:</span>
                  <span className="font-medium text-foreground">
                    Plausible self-hosted
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </main>
  );
}

