import * as dotenv from "dotenv";

// ✅ IMPORTANT: do NOT override env from shell / cron
dotenv.config({
  path: ".env.local",
  override: false,
});

import { SKILL_REGISTRY, type SkillMeta } from "@/lib/seo/skill-registry";
import { writeFileSync } from "fs";
import { join } from "path";

const BASE_URL = process.env.AUDIT_BASE_URL || "http://localhost:3000";

const FETCH_HEADERS = {
  "User-Agent": "WAProQA",
  Accept: "text/html",
};

async function safeFetch(url: string): Promise<Response> {
  return fetch(url, {
    method: "GET",
    headers: FETCH_HEADERS,
  });
}

type PageStatus = "OK_WITH_JOBS" | "OK_EMPTY" | "MISSING" | "ERROR";

interface CheckResult {
  status: PageStatus;
  httpStatus: number;
}

async function checkSkillPage(slug: string): Promise<CheckResult> {
  const url = `${BASE_URL}/remote-jobs/${slug}`;

  try {
    const res = await safeFetch(url);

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

(async () => {
  const promoted: SkillMeta[] = Object.values(SKILL_REGISTRY).filter(
    (skill: SkillMeta) => skill.status === "PROMOTED"
  );

  console.log("\n=== SKILL DISCOVERY AUDIT ===\n");

  const okWithJobs: string[] = [];
  const okEmpty: string[] = [];
  const missing: string[] = [];
  const errors: string[] = [];

  for (const skill of promoted) {
    const result = await checkSkillPage(skill.slug);

    switch (result.status) {
      case "OK_WITH_JOBS":
        okWithJobs.push(skill.slug);
        break;
      case "OK_EMPTY":
        okEmpty.push(skill.slug);
        break;
      case "MISSING":
        missing.push(skill.slug);
        break;
      case "ERROR":
        errors.push(skill.slug);
        break;
    }
  }

  console.log(`✅ OK_WITH_JOBS (${okWithJobs.length})`);
  console.log(`⚠️ OK_EMPTY (${okEmpty.length})`);
  console.log(`❌ MISSING (${missing.length})`);
  console.log(`🔥 ERRORS (${errors.length})\n`);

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

  console.log(`✅ Results persisted to: ${outputPath}\n`);

  await sendDiscordReport({
    okWithJobs: okWithJobs.length,
    okEmpty: okEmpty.length,
    missing: missing.length,
    errors: errors.length,
  });
})();

async function sendDiscordReport(summary: {
  okWithJobs: number;
  okEmpty: number;
  missing: number;
  errors: number;
}) {
  const webhook = process.env.DISCORD_WEBHOOK_URL;

  if (!webhook) {
    console.error("❌ DISCORD_WEBHOOK_URL not set");
    return;
  }

  try {
    const message = [
      "📊 **Skill Discovery Audit**",
      "",
      `✅ OK_WITH_JOBS: ${summary.okWithJobs}`,
      `⚠️ OK_EMPTY: ${summary.okEmpty}`,
      `❌ MISSING: ${summary.missing}`,
      `🔥 ERRORS: ${summary.errors}`,
    ].join("\n");

    await fetch(webhook, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content: message }),
    });
  } catch (error) {
    console.error("Failed to send Discord report:", error);
  }
}
