import { getAtsDashboardRows } from "@/lib/atsDashboard";
import { Badge } from "../../components/ui/badge";
import { formatDistanceToNow } from "date-fns";
import { isAdmin } from "@/lib/auth/isAdmin";
import { redirect } from "next/navigation";

function formatRelativeTime(dateString: string | null): {
  relative: string;
  absolute: string;
} {
  if (!dateString) {
    return { relative: "—", absolute: "" };
  }

  try {
    const date = new Date(dateString);
    if (Number.isNaN(date.getTime())) {
      return { relative: "—", absolute: "" };
    }

    const relative = formatDistanceToNow(date, { addSuffix: true });
    const absolute = date.toISOString().split("T")[0]; // yyyy-mm-dd

    return { relative, absolute };
  } catch {
    return { relative: "—", absolute: "" };
  }
}

function getAtsProviderBadgeVariant(provider: string): "info" | "warning" | "secondary" {
  const normalized = provider.toLowerCase();
  if (normalized === "ashby") {
    return "info"; // blue-ish
  }
  if (normalized === "recruitee") {
    return "warning"; // amber-ish
  }
  return "secondary"; // neutral
}

export default async function AtsSyncPage() {
  if (!(await isAdmin())) redirect("/admin/login");

  const rows = await getAtsDashboardRows();

  return (
    <main className="max-w-5xl mx-auto px-4 py-10 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-foreground mb-2">
          ATS Sync Dashboard
        </h1>
        <p className="text-sm text-muted-foreground">
          Monitor ATS providers, job counts, and last sync activity.
        </p>
      </div>

      {/* Table */}
      {rows.length === 0 ? (
        <div className="rounded-lg border border-border bg-card p-8 text-center">
          <p className="text-muted-foreground">No ATS providers configured yet.</p>
        </div>
      ) : (
        <div className="rounded-lg border border-border bg-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-muted/50 border-b border-border">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Company
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    ATS Provider
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    ATS Key
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Job Count
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Last Job
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {rows.map((row) => {
                  const { relative, absolute } = formatRelativeTime(
                    row.last_job_created_at
                  );

                  return (
                    <tr
                      key={row.company_id}
                      className="hover:bg-muted/30 transition-colors"
                    >
                      <td className="px-4 py-3 text-sm font-medium text-foreground">
                        {row.company_name}
                      </td>
                      <td className="px-4 py-3 text-sm">
                        <Badge variant={getAtsProviderBadgeVariant(row.ats_provider)}>
                          {row.ats_provider}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-sm text-muted-foreground font-mono">
                        {row.ats_key}
                      </td>
                      <td className="px-4 py-3 text-sm text-foreground">
                        {row.total_jobs}
                      </td>
                      <td className="px-4 py-3 text-sm">
                        <div className="flex flex-col">
                          <span className="text-foreground">{relative}</span>
                          {absolute && (
                            <span className="text-xs text-muted-foreground mt-0.5">
                              {absolute}
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </main>
  );
}

