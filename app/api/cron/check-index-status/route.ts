import { NextResponse } from "next/server";
import { isAuthorized } from "../_helpers";
import { inspectUrlIndexStatus } from "@/lib/gsc";
import { logCronToDiscord } from "@/lib/discord-logger";
import { getSiteUrl } from "@/lib/site";
import { remoteJobsConfig } from "@/lib/remoteJobsConfig";
import { getSupabaseAdmin } from "@/lib/supabase-client";

export const runtime = "nodejs";

/**
 * Daily cron endpoint to check Google Search Console index status
 * for important remote job category pages.
 * 
 * Required environment variables:
 * - CRON_SECRET: Shared token for cron authentication
 * - NEXT_PUBLIC_SITE_URL: Site URL (e.g. https://www.workanywhere.pro)
 * - DISCORD_WEBHOOK_URL or DISCORD_CRON_WEBHOOK_URL: Discord webhook URL
 * - GSC_SERVICE_ACCOUNT_EMAIL: Google Search Console service account email
 * - GSC_SERVICE_ACCOUNT_KEY: Service account private key (with \n escaped)
 * - GSC_SITE_URL: Site URL for GSC (e.g. https://www.workanywhere.pro)
 */

const PRIORITY_CATEGORY_SLUGS = [
  "react",
  "typescript",
  "javascript",
  "product-manager",
  "salesforce",
  "marketing",
  "customer-support",
  "account-management",
];

const MAX_URLS_PER_RUN = 20; // safe limit: ~20 * 7s = 140s < 300s

// Derive all category slugs from remoteJobsConfig
const ALL_CATEGORY_SLUGS = remoteJobsConfig
  .map((c) => c.slug)
  .filter((slug): slug is string => Boolean(slug));

export async function GET(request: Request) {
  if (!isAuthorized(request)) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  const route = "/api/cron/check-index-status";
  const startedAt = Date.now();

  await logCronToDiscord({ route, status: "START" });

  try {
    const { searchParams } = new URL(request.url);
    const mode = searchParams.get("mode") ?? "priority";
    
    // Parse pagination params for full mode
    const offset = Number(searchParams.get("offset") ?? "0") || 0;
    const limitParam = Number(searchParams.get("limit") ?? MAX_URLS_PER_RUN);
    const limit =
      limitParam > 0 && limitParam <= MAX_URLS_PER_RUN
        ? limitParam
        : MAX_URLS_PER_RUN;

    // Determine which slugs to check based on mode
    let selectedSlugs: string[];
    let totalCategories: number;

    if (mode === "full") {
      totalCategories = ALL_CATEGORY_SLUGS.length;
      selectedSlugs = ALL_CATEGORY_SLUGS.slice(offset, offset + limit);
    } else {
      // Default to priority mode (or invalid mode falls back to priority)
      totalCategories = PRIORITY_CATEGORY_SLUGS.length;
      selectedSlugs = PRIORITY_CATEGORY_SLUGS;
    }

    const baseUrl = getSiteUrl().replace(/\/$/, "");

    // Short-circuit if no URLs to check
    if (selectedSlugs.length === 0) {
      await logCronToDiscord({
        route,
        status: "DONE",
        meta: {
          checked: 0,
          durationMs: Date.now() - startedAt,
        },
      });

      const webhookUrl =
        process.env.DISCORD_CRON_WEBHOOK_URL || process.env.DISCORD_WEBHOOK_URL;
      if (webhookUrl) {
        try {
          const emptyMessage = `📊 **Index status – remote job categories**\n\nNo URLs to check for mode: ${mode}${mode === "full" ? `, offset: ${offset}` : ""}`;
          await fetch(webhookUrl, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ content: emptyMessage }),
          });
        } catch (error) {
          console.error("[cron] Failed to send empty check message to Discord", error);
        }
      }

      return NextResponse.json({
        ok: true,
        mode,
        offset,
        limit,
        totalCategories,
        checked: 0,
        results: [],
      });
    }

    const urls = selectedSlugs.map(
      (slug) => `${baseUrl}/remote-jobs/${slug}`
    );

    const results = [];
    for (const url of urls) {
      const res = await inspectUrlIndexStatus(url);
      results.push(res);
    }

    // Aggregate counts for summary
    let totalIndexed = 0;
    let totalDiscovered = 0;
    let totalUnknown = 0;

    for (const result of results) {
      if (result.verdict === "INDEXED") {
        totalIndexed++;
      } else if (result.verdict === "DISCOVERED") {
        totalDiscovered++;
      } else {
        // UNKNOWN, NOT_FOUND, CRAWLED, etc.
        totalUnknown++;
      }
    }

    // Store summary in index_reports table
    try {
      const supabase = getSupabaseAdmin();
      const { error: insertError } = await supabase
        .from("index_reports")
        .insert({
          mode,
          indexed: totalIndexed,
          discovered: totalDiscovered,
          unknown: totalUnknown,
        });

      if (insertError) {
        await logCronToDiscord({
          route,
          status: "WARNING",
          meta: {
            warning: `Failed to insert index report: ${insertError.message}`,
          },
        });
        console.error("[cron] Failed to insert index report:", insertError);
      }
    } catch (error: any) {
      await logCronToDiscord({
        route,
        status: "WARNING",
        meta: {
          warning: `Failed to store index report: ${error?.message || "Unknown error"}`,
        },
      });
      console.error("[cron] Error storing index report:", error);
      // Don't throw - continue with Discord logging even if DB insert fails
    }

    // Build a compact Discord message.
    const lines = results.map((r) => {
      const statusEmoji =
        r.verdict === "INDEXED"
          ? "✅"
          : r.verdict === "DISCOVERED"
          ? "🕐"
          : r.verdict === "CRAWLED"
          ? "📥"
          : r.verdict === "NOT_FOUND"
          ? "❌"
          : "❓";

      const shortUrl = r.url.replace(baseUrl, "");
      const coverage = r.coverageState ? ` (${r.coverageState})` : "";
      const lastCrawl = r.lastCrawlTime
        ? ` — last crawl: ${r.lastCrawlTime}`
        : "";

      return `${statusEmoji} \`${shortUrl}\` — ${r.verdict}${coverage}${lastCrawl}`;
    });

    // Build header with mode and slice information
    const headerLine =
      mode === "full"
        ? `📊 **Index status – remote job categories (full mode, ${selectedSlugs.length}/${totalCategories} URLs, offset ${offset})**`
        : `📊 **Index status – remote job categories (priority mode, ${selectedSlugs.length}/${totalCategories} URLs)**`;

    const message = [headerLine, "", ...lines].join("\n");

    const durationMs = Date.now() - startedAt;

    // Send to Discord.
    await logCronToDiscord({
      route,
      status: "DONE",
      meta: {
        checked: urls.length,
        durationMs,
      },
    });

    // Send the formatted message to Discord webhook directly
    const webhookUrl =
      process.env.DISCORD_CRON_WEBHOOK_URL || process.env.DISCORD_WEBHOOK_URL;
    if (webhookUrl) {
      try {
        await fetch(webhookUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ content: message }),
        });
      } catch (error) {
        console.error("[cron] Failed to send index status summary to Discord", error);
      }
    }

    return NextResponse.json({
      ok: true,
      mode,
      offset,
      limit,
      totalCategories,
      checked: urls.length,
      summary: {
        indexed: totalIndexed,
        discovered: totalDiscovered,
        unknown: totalUnknown,
      },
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

