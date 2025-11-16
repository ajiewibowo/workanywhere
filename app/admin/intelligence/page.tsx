import { Card, CardHeader, CardTitle, CardContent } from "@/app/components/ui/card";
import {
  getGlobalJobStats,
  getJobsTimeSeries,
  getRoleMix,
  getTopSkills,
  getRegionBreakdown,
  getSourceBreakdown,
} from "@/lib/intel/jobs";
import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/auth/isAdmin";
import { JobsTimeSeriesSection } from "./jobs-time-series-section";
import { RoleMixChart } from "./role-mix-chart";
import { RegionBreakdownChart } from "./region-breakdown-chart";
import { SourceBreakdownTable } from "./source-breakdown-table";
import { buildJobIntelSummaryText, buildLinkedInPostText } from "@/lib/intel/summary";
import { InsightsExportCard } from "./insights-export-card";

export const dynamic = "force-dynamic";

export default async function IntelligencePage() {
  if (!(await isAdmin())) redirect("/admin/login");

  const [global, timeseries, roleMix, skills, regionBreakdown, sourceBreakdown] =
    await Promise.all([
      getGlobalJobStats(),
      getJobsTimeSeries(30),
      getRoleMix(),
      getTopSkills(20),
      getRegionBreakdown(),
      getSourceBreakdown(),
    ]);

  const summaryInput = {
    global,
    timeseries,
    roleMix,
    regions: regionBreakdown,
    sources: sourceBreakdown,
    rangeDays: 30,
  };

  const insightSummaryDefault = buildJobIntelSummaryText(summaryInput);
  const insightLinkedinDefault = buildLinkedInPostText(summaryInput);

  return (
    <div className="max-w-6xl mx-auto space-y-10 p-6">
      <h1 className="text-3xl font-bold">Job Intelligence Dashboard</h1>

      {/* SUMMARY CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader><CardTitle>Total Open Jobs</CardTitle></CardHeader>
          <CardContent className="text-3xl font-semibold">{global.totalOpen}</CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>New Jobs (7d)</CardTitle></CardHeader>
          <CardContent className="text-3xl font-semibold">{global.new7d}</CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>New Jobs (30d)</CardTitle></CardHeader>
          <CardContent className="text-3xl font-semibold">{global.new30d}</CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Companies Hiring</CardTitle></CardHeader>
          <CardContent className="text-3xl font-semibold">{global.companiesHiring}</CardContent>
        </Card>
      </div>

      {/* TIME SERIES CHART */}
      <Card>
        <CardHeader>
          <CardTitle>New Jobs — Last 30 Days</CardTitle>
        </CardHeader>
        <CardContent>
          <JobsTimeSeriesSection initialData={timeseries} />
        </CardContent>
      </Card>

      {/* ROLE MIX */}
      <Card>
        <CardHeader><CardTitle>Role Mix (Open Jobs)</CardTitle></CardHeader>
        <CardContent>
          <RoleMixChart data={roleMix} />
        </CardContent>
      </Card>

      {/* TOP SKILLS */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0">
          <CardTitle>Top Skills (Open Jobs)</CardTitle>
          <a
            href="/api/admin/job-intel/export?kind=skills"
            className="text-xs text-muted-foreground hover:underline"
          >
            Download CSV
          </a>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {skills.map((s) => (
              <div key={s.skill} className="flex justify-between border p-2 rounded">
                <span>{s.skill}</span>
                <span className="font-semibold">{s.count}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* REGION BREAKDOWN & SOURCE PERFORMANCE */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* REGION BREAKDOWN */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <CardTitle>Hiring by Region</CardTitle>
            <a
              href="/api/admin/job-intel/export?kind=region"
              className="text-xs text-muted-foreground hover:underline"
            >
              Download CSV
            </a>
          </CardHeader>
          <CardContent>
            <RegionBreakdownChart data={regionBreakdown} />
          </CardContent>
        </Card>

        {/* SOURCE PERFORMANCE */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <CardTitle>Source Performance</CardTitle>
            <a
              href="/api/admin/job-intel/export?kind=source"
              className="text-xs text-muted-foreground hover:underline"
            >
              Download CSV
            </a>
          </CardHeader>
          <CardContent>
            <SourceBreakdownTable data={sourceBreakdown} />
          </CardContent>
        </Card>
      </div>

      {/* INSIGHT EXPORT */}
      <InsightsExportCard
        defaultSummaryText={insightSummaryDefault}
        defaultLinkedinText={insightLinkedinDefault}
      />
    </div>
  );
}

