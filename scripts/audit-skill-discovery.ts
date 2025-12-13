import * as dotenv from "dotenv";
import { SKILL_REGISTRY, type SkillMeta } from "@/lib/seo/skill-registry";
import { writeFileSync } from "fs";
import { join } from "path";

/**
 * Load env safely:
 * - Local dev: load .env.local
 * - VPS / prod: do NOT override system env
 */
dotenv.config({
  path: ".env.local",
  override: false,
});

/**
 * Resolve runtime target WITHOUT shell exports
 * - If explicitly provided → use it
 * - Production (cron / VPS) → prod domain
 * - Otherwise (local) → localhost
 */
function resolveBaseUrl(): string {
  if (process.env.AUDIT_BASE_URL) {
    return process.env.AUDIT_BASE_URL;
  }

  if (process.env.NODE_ENV === "production") {
    return "https://workanywhere.pro";
  }

  return "http://localhost:3000";
}

const BASE_URL = resolveBaseUrl();

const FETCH_HEADERS = {
  "User-Agent": "WAProQA",
  Accept: "text/html",
};

type PageStatus = "OK_WITH_JOBS" | "OK_EMPTY" | "MISSING" | "ERROR";

interface CheckResult {
  status: PageStatus;
  httpStatus: number;
}

async function checkSkillPage(slug: string): Promise<CheckResult> {
  const url = `${BASE_URL}/remote-jobs/${slug}`;

  try {
    const res = await fetch(url, {
      method: "GET",
      headers: FETCH_HEADERS,
    });

    if (!res.ok) {
      if (res.status === 404) {
        return { status: "MISSING", httpStatus: 404 };
      }
      throw new Error(`HTTP ${res.status}`);
    }

    const html = await res.text();
    const isEmpty = /No remote .* jobs found yet/i.test(html);

    return {
      status: isEmpty ? "OK_EMPTY" : "OK_WITH_JOBS",
      httpStatus: 200,
    };
  } catch (error) {
    console.error(`Error checking ${slug}:`, error);
    return { status: "ERROR", httpStatus: 0 };
  }
}

async function sendDiscordReport(summary: {
  okWithJobs: number;
  okEmpty: number;
  missing: number;
  errors: number;
}) {
  const webhook = process.env.DISCORD_WEBHOOK_URL;

  if (!webhook) {
    console.warn("⚠️ DISCORD_WEBHOOK_URL not set — skipping Discord report");
    return;
  }

  const message = [
    "📊 **Skill Discovery Audit**",
    "",
    `✅ OK_WITH_JOBS: ${summary.okWithJobs}`,
    `⚠️ OK_EMPTY: ${summary.okEmpty}`,
    `❌ MISSING: ${summary.missing}`,
    `🔥 ERRORS: ${summary.errors}`,
  ].join("\n");

  try {
    await fetch(webhook, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content: message }),
    });

    console.log("✅ Discord report sent");
  } catch (err) {
    console.error("❌ Failed to send Discord report:", err);
  }
}

(async () => {
  console.log("=== SKILL DISCOVERY AUDIT ===");
  console.log("Runtime target:", BASE_URL);

  const promoted: SkillMeta[] = Object.values(SKILL_REGISTRY).filter(
    (skill) => skill.status === "PROMOTED"
  );

  const okWithJobs: string[] = [];
  const okEmpty: string[] = [];
  const missing: string[] = [];
  const errors: string[] = [];

  for (const skill of promoted) {
    const result = await checkSkillPage(skill.slug);

    if (result.status === "OK_WITH_JOBS") okWithJobs.push(skill.slug);
    if (result.status === "OK_EMPTY") okEmpty.push(skill.slug);
    if (result.status === "MISSING") missing.push(skill.slug);
    if (result.status === "ERROR") errors.push(skill.slug);
  }

  // Console summary (always visible in local & cron logs)
  console.log("Summary:", {
    total: promoted.length,
    okWithJobs: okWithJobs.length,
    okEmpty: okEmpty.length,
    missing: missing.length,
    errors: errors.length,
  });

  const outputPath = join(
    process.cwd(),
    "data",
    "skill-discovery-status.json"
  );

  writeFileSync(
    outputPath,
    JSON.stringify(
      {
        generatedAt: new Date().toISOString(),
        ok_with_jobs: okWithJobs,
        ok_empty: okEmpty,
        missing,
        errors,
      },
      null,
      2
    ),
    "utf-8"
  );

  console.log(`✅ Results persisted to: ${outputPath}`);

  await sendDiscordReport({
    okWithJobs: okWithJobs.length,
    okEmpty: okEmpty.length,
    missing: missing.length,
    errors: errors.length,
  });
})();
