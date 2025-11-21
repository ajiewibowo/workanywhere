import { Card, CardHeader, CardTitle, CardContent } from "@/app/components/ui/card";
import { getSupabaseAdmin } from "@/lib/supabase-client";
import { isAdmin } from "@/lib/auth/isAdmin";
import { redirect } from "next/navigation";
import { DirectoryTargetsTable } from "./directory-targets-table";
import type { AutomationDirectoryTarget } from "../types";

export const dynamic = "force-dynamic";

export default async function DirectoryTargetsPage() {
  if (!(await isAdmin())) redirect("/admin/login");

  const supabase = getSupabaseAdmin();

  const { data: targets, error } = await supabase
    .from("automation_directory_targets")
    .select("*")
    .order("active", { ascending: false })
    .order("mode", { ascending: true })
    .order("priority", { ascending: false })
    .order("name", { ascending: true });

  if (error) {
    console.error("Error fetching directory targets:", error);
  }

  const directoryTargets: AutomationDirectoryTarget[] = targets || [];

  // Calculate summary stats
  const totalDirectories = directoryTargets.length;
  const activeAutoCount = directoryTargets.filter(
    (t) => t.active && t.mode === "auto"
  ).length;
  const activeManualCount = directoryTargets.filter(
    (t) => t.active && t.mode === "manual"
  ).length;
  const listedCount = directoryTargets.filter(
    (t) => t.listing_status === "listed"
  ).length;
  const notFoundCount = directoryTargets.filter(
    (t) => t.listing_status === "not_found"
  ).length;
  const errorCount = directoryTargets.filter(
    (t) => t.listing_status === "error"
  ).length;

  // Find most recent submit and listing check
  const lastSubmit = directoryTargets
    .filter((t) => t.last_submitted_at)
    .sort(
      (a, b) =>
        new Date(b.last_submitted_at!).getTime() -
        new Date(a.last_submitted_at!).getTime()
    )[0]?.last_submitted_at;

  const lastListingCheck = directoryTargets
    .filter((t) => t.last_listing_check_at)
    .sort(
      (a, b) =>
        new Date(b.last_listing_check_at!).getTime() -
        new Date(a.last_listing_check_at!).getTime()
    )[0]?.last_listing_check_at;

  const formatLastActivity = (dateString: string | null | undefined) => {
    if (!dateString) return "—";
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-10 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-foreground mb-2">
          Automation – Directory Targets
        </h1>
        <p className="text-sm text-muted-foreground">
          Configuration and status for the Playwright directory submission bot.
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 lg:grid-cols-8 gap-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Total Directories</CardTitle>
          </CardHeader>
          <CardContent className="text-3xl font-semibold">
            {totalDirectories}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Active Auto</CardTitle>
          </CardHeader>
          <CardContent className="text-3xl font-semibold text-emerald-500">
            {activeAutoCount}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Active Manual</CardTitle>
          </CardHeader>
          <CardContent className="text-3xl font-semibold text-amber-500">
            {activeManualCount}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Listed</CardTitle>
          </CardHeader>
          <CardContent className="text-3xl font-semibold text-emerald-400">
            {listedCount}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Not Found</CardTitle>
          </CardHeader>
          <CardContent className="text-3xl font-semibold text-amber-400">
            {notFoundCount}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Errors</CardTitle>
          </CardHeader>
          <CardContent className="text-3xl font-semibold text-rose-400">
            {errorCount}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Last Submit</CardTitle>
          </CardHeader>
          <CardContent className="text-base font-medium text-muted-foreground">
            {formatLastActivity(lastSubmit)}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Last Check</CardTitle>
          </CardHeader>
          <CardContent className="text-base font-medium text-muted-foreground">
            {formatLastActivity(lastListingCheck)}
          </CardContent>
        </Card>
      </div>

      {/* Table */}
      {directoryTargets.length === 0 ? (
        <div className="rounded-lg border border-border bg-card p-8 text-center">
          <p className="text-muted-foreground">
            No directory targets configured yet.
          </p>
        </div>
      ) : (
        <DirectoryTargetsTable targets={directoryTargets} />
      )}
    </div>
  );
}
