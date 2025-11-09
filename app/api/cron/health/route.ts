import { createClient } from "@supabase/supabase-js";
import {
  isAuthorized,
  runStepSafe,
  sendCronSummaryToDiscord,
  type StepResult,
} from "../_helpers";

export const runtime = "nodejs";

async function checkSupabase(): Promise<void> {
  const supabaseUrl =
    process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error(
      `Missing Supabase env vars: ${!supabaseUrl ? "SUPABASE_URL" : ""} ${!serviceRoleKey ? "SUPABASE_SERVICE_ROLE_KEY" : ""}`.trim()
    );
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });

  const { error } = await supabase
    .from("jobs")
    .select("id", { count: "exact", head: true })
    .limit(1);

  if (error) {
    throw new Error(`Supabase query failed: ${error.message}`);
  }
}

async function checkSitemap(): Promise<void> {
  const siteUrl =
    process.env.SITE_URL ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    "https://workanywhere.pro";
  const sitemapUrl = `${siteUrl.replace(/\/$/, "")}/sitemap.xml`;

  const res = await fetch(sitemapUrl);

  if (!res.ok) {
    throw new Error(`Sitemap check failed: ${res.status} ${res.statusText}`);
  }
}

async function checkEnvironment(): Promise<void> {
  const missing: string[] = [];

  // Check SUPABASE_URL or NEXT_PUBLIC_SUPABASE_URL (at least one should exist)
  if (
    !process.env.SUPABASE_URL &&
    !process.env.NEXT_PUBLIC_SUPABASE_URL
  ) {
    missing.push("SUPABASE_URL or NEXT_PUBLIC_SUPABASE_URL");
  }

  // Check other required vars
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    missing.push("SUPABASE_SERVICE_ROLE_KEY");
  }
  if (!process.env.DISCORD_WEBHOOK_URL) {
    missing.push("DISCORD_WEBHOOK_URL");
  }
  if (!process.env.OPENAI_API_KEY) {
    missing.push("OPENAI_API_KEY");
  }

  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(", ")}`);
  }
}

export async function GET(req: Request) {
  if (!isAuthorized(req)) {
    return new Response("Unauthorized", { status: 401 });
  }

  const results: StepResult[] = [];

  // Run Supabase check
  const supabaseResult = await runStepSafe("supabase", checkSupabase);
  results.push(supabaseResult);

  // Run sitemap check
  const sitemapResult = await runStepSafe("sitemap", checkSitemap);
  results.push(sitemapResult);

  // Run environment check
  const envResult = await runStepSafe("env", checkEnvironment);
  results.push(envResult);

  const ok = results.every((r) => r.ok);

  // Send Discord summary regardless of success or partial failure
  await sendCronSummaryToDiscord("cron/health", results);

  return new Response(JSON.stringify({ ok, results }), {
    status: ok ? 200 : 207,
    headers: { "Content-Type": "application/json" },
  });
}

