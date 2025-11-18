import { getUnifiedAtsDashboardData } from "@/lib/atsDashboard";
import { Badge } from "../../components/ui/badge";
import { isAdmin } from "@/lib/auth/isAdmin";
import { redirect } from "next/navigation";

function getAtsTypeBadgeVariant(atsType: string): "info" | "warning" | "secondary" {
  const normalized = atsType.toLowerCase();
  if (normalized === "ashby") {
    return "info"; // blue-ish
  }
  if (normalized === "greenhouse") {
    return "secondary"; // neutral
  }
  if (normalized === "lever") {
    return "secondary"; // neutral
  }
  if (normalized === "workable") {
    return "secondary"; // neutral
  }
  if (normalized === "jobicy") {
    return "warning"; // amber-ish
  }
  return "secondary";
}

function getHealthStatusBadgeVariant(
  healthStatus: string | null
): "default" | "secondary" | "warning" | "outline" | "success" {
  if (!healthStatus) {
    return "outline"; // pending/unknown
  }
  const normalized = healthStatus.toLowerCase();
  if (normalized === "ok") {
    return "success"; // green
  }
  if (normalized === "error") {
    return "warning"; // amber/red-ish
  }
  return "outline"; // pending
}

export default async function AtsSyncPage() {
  if (!(await isAdmin())) redirect("/admin/login");

  const dashboardData = await getUnifiedAtsDashboardData();

  return (
    <main className="max-w-7xl mx-auto px-4 py-10 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-foreground mb-2">
          ATS Sync Dashboard
        </h1>
        <p className="text-sm text-muted-foreground">
          Monitor unified ATS pipeline based on ats_companies. Shows all ATS types: ashby, greenhouse, lever, workable, jobicy.
        </p>
      </div>

      {/* Summary by ATS Type */}
      {dashboardData.summaryByType.length > 0 && (
        <div className="rounded-lg border border-border bg-card overflow-hidden">
          <div className="px-6 py-4 border-b border-border bg-muted/30">
            <h2 className="text-lg font-semibold text-foreground">
              Summary by ATS Type
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-muted/50 border-b border-border">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    ATS Type
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Total Companies
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Active
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Health Status
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Total Jobs
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {dashboardData.summaryByType.map((summary) => (
                  <tr
                    key={summary.ats_type}
                    className="hover:bg-muted/30 transition-colors"
                  >
                    <td className="px-4 py-3 text-sm font-medium text-foreground">
                      <Badge variant={getAtsTypeBadgeVariant(summary.ats_type)}>
                        {summary.ats_type}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-sm text-foreground">
                      {summary.total_companies}
                    </td>
                    <td className="px-4 py-3 text-sm text-foreground">
                      {summary.active_companies}
                    </td>
                    <td className="px-4 py-3 text-sm">
                      <div className="flex flex-col gap-1">
                        <span className="text-xs">
                          <span className="text-green-600 dark:text-green-400">✓ OK:</span> {summary.ok_companies}
                        </span>
                        <span className="text-xs">
                          <span className="text-red-600 dark:text-red-400">✗ Error:</span> {summary.error_companies}
                        </span>
                        <span className="text-xs">
                          <span className="text-muted-foreground">⏳ Pending:</span> {summary.pending_companies}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm font-medium text-foreground">
                      {summary.total_jobs.toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Companies Table */}
      {dashboardData.companies.length === 0 ? (
        <div className="rounded-lg border border-border bg-card p-8 text-center">
          <p className="text-muted-foreground">No ATS companies configured yet.</p>
        </div>
      ) : (
        <div className="rounded-lg border border-border bg-card overflow-hidden">
          <div className="px-6 py-4 border-b border-border bg-muted/30">
            <h2 className="text-lg font-semibold text-foreground">
              ATS Companies ({dashboardData.companies.length})
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-muted/50 border-b border-border">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Company
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Domain
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    ATS Type
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Health
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Ashby Info
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Jobs
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Last sync
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Jobs (last)
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {dashboardData.companies.map((company) => (
                  <tr
                    key={company.id}
                    className="hover:bg-muted/30 transition-colors"
                  >
                    <td className="px-4 py-3 text-sm font-medium text-foreground">
                      <div>
                        {company.company_name}
                        {company.last_sync_error && (
                          <p className="mt-1 text-[10px] text-amber-400 line-clamp-1">
                            Last error: {company.last_sync_error}
                          </p>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm text-muted-foreground">
                      {company.company_domain || "—"}
                    </td>
                    <td className="px-4 py-3 text-sm">
                      <Badge variant={getAtsTypeBadgeVariant(company.ats_type)}>
                        {company.ats_type}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-sm">
                      <Badge
                        variant={company.is_active ? "default" : "secondary"}
                      >
                        {company.is_active ? "Active" : "Inactive"}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-sm">
                      <Badge
                        variant={getHealthStatusBadgeVariant(company.health_status)}
                      >
                        {company.health_status || "Pending"}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-sm text-muted-foreground">
                      {company.ats_type === "ashby" ? (
                        <div className="flex flex-col gap-1">
                          {company.ashby_n_jobs !== null && (
                            <span className="text-xs">
                              Jobs: {company.ashby_n_jobs}
                            </span>
                          )}
                          {company.ashby_confidence && (
                            <span className="text-xs">
                              Confidence: {company.ashby_confidence}
                            </span>
                          )}
                          {company.ashby_n_jobs === null &&
                            company.ashby_confidence === null && (
                              <span className="text-xs">—</span>
                            )}
                        </div>
                      ) : (
                        <span className="text-xs">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-sm font-medium text-foreground">
                      {company.total_jobs.toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-sm text-right text-muted-foreground whitespace-nowrap">
                      {company.last_synced_at ? (
                        <span>
                          {new Date(company.last_synced_at).toLocaleString("en-US", {
                            year: "2-digit",
                            month: "2-digit",
                            day: "2-digit",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      ) : (
                        <span className="italic text-muted-foreground/60">never</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-sm text-right">
                      {typeof company.last_sync_jobs_count === "number"
                        ? company.last_sync_jobs_count.toLocaleString()
                        : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </main>
  );
}

