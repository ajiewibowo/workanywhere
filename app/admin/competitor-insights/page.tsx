import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/app/components/ui/card";
import { Badge } from "@/app/components/ui/badge";
import { isAdmin } from "@/lib/auth/isAdmin";
import { redirect } from "next/navigation";
import {
  getCompetitorSummaries,
  getRecentSchemaSnapshots,
  extractSchemaType,
  type CompetitorSummary,
  type SchemaSnapshot,
} from "@/lib/competitorInsights";
import { CompetitorComparisonChart } from "@/components/admin/competitor-insights/CompetitorComparisonChart";

export const dynamic = "force-dynamic";

function formatTimestamp(timestamp: string | null): string {
  if (!timestamp) return "Never";

  const date = new Date(timestamp);
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function truncateUrl(url: string, maxLength: number = 60): string {
  if (url.length <= maxLength) return url;
  return url.substring(0, maxLength - 3) + "...";
}

function getSchemaTypeBadgeVariant(
  type: string
): "default" | "secondary" | "info" | "outline" {
  if (type.includes("JobPosting")) return "info";
  if (type.includes("Organization")) return "default";
  if (type.includes("BreadcrumbList")) return "secondary";
  return "outline";
}

export default async function CompetitorInsightsPage() {
  if (!(await isAdmin())) redirect("/admin/login");

  let summaries: CompetitorSummary[] = [];
  let recentSnapshots: SchemaSnapshot[] = [];
  let error: string | null = null;

  try {
    [summaries, recentSnapshots] = await Promise.all([
      getCompetitorSummaries(),
      getRecentSchemaSnapshots(50),
    ]);
  } catch (err) {
    error =
      err instanceof Error
        ? err.message
        : "Failed to load competitor insights. Check Supabase connection.";
  }

  // Prepare chart data
  const chartData = summaries.map((summary) => ({
    competitor: summary.competitorSlug,
    sitemapUrls: summary.latestTotalUrls || 0,
    jobPostings: summary.jobPostingBlocks,
  }));

  return (
    <main className="max-w-7xl mx-auto px-4 py-10 space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground mb-2">
            Competitor Insights
          </h1>
          <p className="text-sm text-muted-foreground">
            Sitemaps & Schema snapshots from RemoteOK, Remotive, WWR, Himalayas, Jobicy, FlexJobs, RWFA, etc.
          </p>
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

      {/* Empty State */}
      {!error && summaries.length === 0 && (
        <Card>
          <CardHeader>
            <CardTitle>No Competitor Data Yet</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              No competitor data yet. Run the Playwright competitor engine first.
            </p>
          </CardContent>
        </Card>
      )}

      {/* Section A: Summary Cards per Competitor */}
      {summaries.length > 0 && (
        <>
          <div>
            <h2 className="text-xl font-semibold text-foreground mb-4">
              Competitor Summaries
            </h2>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {summaries.map((summary) => {
                const isWA = summary.competitorSlug === "workanywhere";
                const cardClass = isWA
                  ? "border-blue-500/50 shadow-lg shadow-blue-500/20"
                  : "";

                return (
                  <Card key={summary.competitorSlug} className={cardClass}>
                    <CardHeader className="pb-3">
                      <CardTitle className="text-base font-semibold">
                        {summary.competitorName}
                      </CardTitle>
                      <CardDescription className="text-xs">
                        {summary.competitorSlug}
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="flex flex-wrap gap-2">
                        <Badge variant="default">
                          URLs: {summary.latestTotalUrls?.toLocaleString() || "N/A"}
                        </Badge>
                        <Badge variant="secondary">
                          Schema: {summary.totalSchemaBlocks.toLocaleString()}
                        </Badge>
                        <Badge variant="info">
                          Jobs: {summary.jobPostingBlocks.toLocaleString()}
                        </Badge>
                      </div>
                      <div className="text-xs text-muted-foreground">
                        Last run: {formatTimestamp(summary.latestRunAt)}
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>

          {/* Section B: Comparison Chart */}
          <div>
            <h2 className="text-xl font-semibold text-foreground mb-4">
              URL vs Schema Comparison
            </h2>
            <CompetitorComparisonChart data={chartData} />
          </div>

          {/* Section C: Recent Schema Snapshots Table */}
          <div>
            <h2 className="text-xl font-semibold text-foreground mb-4">
              Recent Schema Snapshots
            </h2>
            <Card>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-muted/50 border-b border-border">
                      <tr>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                          Competitor
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                          Page Type
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                          URL
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                          Title
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                          Schema @type
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                          Captured
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {recentSnapshots.length === 0 && (
                        <tr>
                          <td
                            colSpan={6}
                            className="px-4 py-8 text-center text-sm text-muted-foreground"
                          >
                            No schema snapshots yet.
                          </td>
                        </tr>
                      )}
                      {recentSnapshots.map((snapshot) => {
                        const schemaType = extractSchemaType(snapshot.jsonld);
                        return (
                          <tr
                            key={snapshot.id}
                            className="hover:bg-muted/30 transition-colors"
                          >
                            <td className="px-4 py-3 text-sm">
                              <div className="font-medium text-foreground">
                                {snapshot.competitor_name}
                              </div>
                              <div className="text-xs text-muted-foreground">
                                {snapshot.competitor_slug}
                              </div>
                            </td>
                            <td className="px-4 py-3 text-sm">
                              <code className="text-xs bg-muted px-2 py-1 rounded">
                                {snapshot.page_type}
                              </code>
                            </td>
                            <td className="px-4 py-3 text-sm max-w-xs">
                              <div className="truncate text-foreground">
                                {truncateUrl(snapshot.url)}
                              </div>
                            </td>
                            <td className="px-4 py-3 text-sm max-w-md">
                              <div className="truncate text-foreground">
                                {snapshot.title || "(no title)"}
                              </div>
                            </td>
                            <td className="px-4 py-3 text-sm">
                              <Badge variant={getSchemaTypeBadgeVariant(schemaType)}>
                                {schemaType}
                              </Badge>
                            </td>
                            <td className="px-4 py-3 text-sm text-muted-foreground whitespace-nowrap">
                              {formatTimestamp(snapshot.captured_at)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </main>
  );
}
