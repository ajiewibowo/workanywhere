import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-client";
import { recalcCompanyInsights } from "@/lib/companies/recalcCompanyInsights";
import { logCronToDiscord } from "@/lib/discord-logger";
import { isAuthorized } from "../_helpers";

export const runtime = "nodejs";

export async function GET(req: Request) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const route = "/api/cron/recalc-company-insights";
  const startedAt = Date.now();

  await logCronToDiscord({ route, status: "START" });

  try {
    const supabase = getSupabaseAdmin();
    const url = new URL(req.url);
    const companyId = url.searchParams.get("companyId");
    const limit = parseInt(url.searchParams.get("limit") || "50", 10);
    const offset = parseInt(url.searchParams.get("offset") || "0", 10);

    // Single company mode
    if (companyId) {
      const result = await recalcCompanyInsights(supabase, companyId);

      const durationMs = Date.now() - startedAt;

      await logCronToDiscord({
        route,
        status: result.ok ? "DONE" : "ERROR",
        meta: {
          mode: "single",
          companyId,
          durationMs,
          jobCount: result.jobCount,
          ok: result.ok,
          reason: result.reason,
        },
        errorMessage: result.ok ? undefined : result.reason,
      });

      return NextResponse.json({
        mode: "single",
        companyId,
        result,
        durationMs,
      });
    }

    // Batch mode: fetch companies with jobs
    const { data: companies, error: companiesError } = await supabase
      .from("companies")
      .select("id")
      .not("id", "is", null)
      .range(offset, offset + limit - 1);

    if (companiesError) {
      throw new Error(`Failed to fetch companies: ${companiesError.message}`);
    }

    if (!companies || companies.length === 0) {
      const durationMs = Date.now() - startedAt;
      await logCronToDiscord({
        route,
        status: "DONE",
        meta: {
          mode: "batch",
          processed: 0,
          success: 0,
          failed: 0,
          durationMs,
        },
      });

      return NextResponse.json({
        mode: "batch",
        processed: 0,
        success: 0,
        failed: 0,
        durationMs,
        results: [],
      });
    }

    // Process each company
    const results: Array<{
      companyId: string;
      ok: boolean;
      jobCount: number;
      hiringStatus?: string;
      reason?: string;
    }> = [];

    let successCount = 0;
    let failedCount = 0;
    let totalJobsExamined = 0;

    for (const company of companies) {
      const result = await recalcCompanyInsights(supabase, company.id);
      totalJobsExamined += result.jobCount;

      results.push({
        companyId: company.id,
        ok: result.ok,
        jobCount: result.jobCount,
        hiringStatus: result.insights?.hiring_status,
        reason: result.reason,
      });

      if (result.ok) {
        successCount++;
      } else {
        failedCount++;
      }
    }

    const durationMs = Date.now() - startedAt;

    await logCronToDiscord({
      route,
      status: failedCount === 0 ? "DONE" : "ERROR",
      meta: {
        mode: "batch",
        processed: companies.length,
        success: successCount,
        failed: failedCount,
        totalJobsExamined,
        durationMs,
        offset,
        limit,
      },
      errorMessage:
        failedCount > 0 ? `${failedCount} companies failed to process` : undefined,
    });

    return NextResponse.json({
      mode: "batch",
      processed: companies.length,
      success: successCount,
      failed: failedCount,
      totalJobsExamined,
      durationMs,
      offset,
      limit,
      results,
    });
  } catch (error: any) {
    const durationMs = Date.now() - startedAt;
    await logCronToDiscord({
      route,
      status: "ERROR",
      errorMessage: error?.message || "Unknown error",
      meta: { durationMs },
    });
    throw error;
  }
}

