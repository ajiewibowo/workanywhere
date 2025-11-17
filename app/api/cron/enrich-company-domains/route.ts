// app/api/cron/enrich-company-domains/route.ts
// Cron endpoint to enrich companies.domain from jobs table
// - Queries companies without domain
// - Extracts domain from job URLs (source_url, apply_url)
// - Updates companies.domain and logo_status

import { createClient } from "@/lib/supabase/server-admin";
import { isAuthorized } from "../_helpers";
import { logCronToDiscord } from "@/lib/discord-logger";
import { parseHost } from "@/lib/utils/domain";

export const runtime = "nodejs";

const DEFAULT_LIMIT = 50;

interface EnrichResult {
  processed: number;
  updated: number;
  skipped: number;
  noDomainFound: number;
}

/**
 * Extract domain from job URLs
 * Priority: source_url -> apply_url
 * Uses parseHost directly which handles URL parsing and validation
 */
function extractDomainFromJob(job: {
  source_url?: string | null;
  apply_url?: string | null;
}): string | null {
  // Try source_url first
  if (job.source_url) {
    const parsed = parseHost(job.source_url);
    if (parsed) return parsed;
  }

  // Try apply_url as fallback
  if (job.apply_url) {
    const parsed = parseHost(job.apply_url);
    if (parsed) return parsed;
  }

  return null;
}

export async function GET(request: Request) {
  // Auth check
  if (!isAuthorized(request)) {
    return new Response("Unauthorized", { status: 401 });
  }

  const route = "/api/cron/enrich-company-domains";
  const startedAt = Date.now();

  // Parse query parameters
  const url = new URL(request.url);
  const limitParam = url.searchParams.get("limit");
  const limit = limitParam ? Math.min(Math.max(parseInt(limitParam, 10) || DEFAULT_LIMIT, 1), 200) : DEFAULT_LIMIT;

  await logCronToDiscord({
    route,
    status: "START",
    meta: { limit },
  });

  try {
    const supabase = createClient();

    // Query companies without domain
    const { data: companies, error: fetchError } = await supabase
      .from("companies")
      .select("id, name, domain, logo_status")
      .or("domain.is.null,domain.eq.")
      .limit(limit);

    if (fetchError) {
      throw new Error(`Failed to fetch companies: ${fetchError.message}`);
    }

    if (!companies || companies.length === 0) {
      const durationMs = Date.now() - startedAt;
      await logCronToDiscord({
        route,
        status: "DONE",
        meta: {
          processed: 0,
          updated: 0,
          skipped: 0,
          noDomainFound: 0,
          durationMs,
          message: "No companies without domain found",
        },
      });

      return new Response(
        JSON.stringify({ ok: true, processed: 0, updated: 0, skipped: 0 }),
        { status: 200, headers: { "content-type": "application/json" } }
      );
    }

    console.log(`[enrich-domains] Processing ${companies.length} companies...`);

    const result: EnrichResult = {
      processed: 0,
      updated: 0,
      skipped: 0,
      noDomainFound: 0,
    };

    // Process each company
    for (const company of companies) {
      result.processed++;

      try {
        // Find one job for this company
        const { data: jobs, error: jobError } = await supabase
          .from("jobs")
          .select("source_url, apply_url")
          .eq("company_id", company.id)
          .limit(1);

        if (jobError) {
          console.warn(`[enrich-domains] Failed to fetch jobs for company ${company.id}: ${jobError.message}`);
          result.skipped++;
          continue;
        }

        if (!jobs || jobs.length === 0) {
          // No jobs found - optionally set logo_status to 'no-domain'
          // But don't update domain (leave it null)
          result.noDomainFound++;
          continue;
        }

        // Extract domain from job URLs
        const domain = extractDomainFromJob(jobs[0]);

        if (domain) {
          // Update company domain
          const updateData: {
            domain: string;
            logo_status?: string;
          } = {
            domain,
          };

          // If logo_status is 'no-domain', set to 'pending' so it can be processed
          if (company.logo_status === "no-domain") {
            updateData.logo_status = "pending";
          }

          const { error: updateError } = await supabase
            .from("companies")
            .update(updateData)
            .eq("id", company.id);

          if (updateError) {
            console.warn(`[enrich-domains] Failed to update company ${company.id}: ${updateError.message}`);
            result.skipped++;
          } else {
            result.updated++;
            console.log(`[enrich-domains] ✅ ${company.name} → ${domain}`);
          }
        } else {
          // No valid domain found - optionally set logo_status to 'no-domain'
          // But don't update domain (leave it null)
          result.noDomainFound++;
        }
      } catch (error) {
        console.warn(`[enrich-domains] Error processing company ${company.id}:`, error);
        result.skipped++;
      }
    }

    const durationMs = Date.now() - startedAt;

    await logCronToDiscord({
      route,
      status: "DONE",
      meta: {
        ...result,
        durationMs,
      },
    });

    return new Response(
      JSON.stringify({
        ok: true,
        ...result,
      }),
      {
        status: 200,
        headers: { "content-type": "application/json" },
      }
    );
  } catch (error: any) {
    const durationMs = Date.now() - startedAt;
    await logCronToDiscord({
      route,
      status: "ERROR",
      errorMessage: error?.message || "Unknown error",
      meta: { durationMs },
    });

    console.error("[enrich-domains] Error:", error);

    return new Response(
      JSON.stringify({
        ok: false,
        error: error?.message || "Unknown error",
        durationMs,
      }),
      {
        status: 500,
        headers: { "content-type": "application/json" },
      }
    );
  }
}

