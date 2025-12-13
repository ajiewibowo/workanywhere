import { SKILL_REGISTRY, type SkillMeta } from "@/lib/seo/skill-registry";
import { writeFileSync } from "fs";
import { join } from "path";

const BASE_URL = "http://localhost:3000";

type PageStatus = "OK_WITH_JOBS" | "OK_EMPTY" | "MISSING" | "ERROR";

interface CheckResult {
  status: PageStatus;
  httpStatus: number;
}

async function checkSkillPage(slug: string): Promise<CheckResult> {
  const url = `${BASE_URL}/remote-jobs/${slug}`;
  try {
    const res = await fetch(url, { method: "GET", redirect: "follow" });
    
    if (res.status === 404) {
      return { status: "MISSING", httpStatus: 404 };
    }
    
    if (res.status !== 200) {
      return { status: "ERROR", httpStatus: res.status };
    }
    
    // Read HTML to check for empty state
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

  console.log(`\n=== SKILL DISCOVERY AUDIT ===\n`);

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

  console.log(`✅ OK_WITH_JOBS (${okWithJobs.length}):`);
  okWithJobs.forEach((slug) => console.log(`- ${slug}`));
  console.log();

  console.log(`⚠️ OK_EMPTY (${okEmpty.length}):`);
  okEmpty.forEach((slug) => console.log(`- ${slug}`));
  console.log();

  console.log(`❌ MISSING (${missing.length}):`);
  if (missing.length === 0) {
    console.log(`(should be empty now)`);
  } else {
    missing.forEach((slug) => console.log(`- ${slug}`));
  }
  console.log();

  console.log(`⚠️ ERROR (${errors.length}):`);
  if (errors.length === 0) {
    console.log(`(if any)`);
  } else {
    errors.forEach((slug) => console.log(`- ${slug}`));
  }
  console.log();

  console.log(`📊 Summary:`);
  console.log(`- Total promoted: ${promoted.length}`);
  console.log(`- With jobs: ${okWithJobs.length}`);
  console.log(`- Empty pages: ${okEmpty.length}`);
  console.log(`- Missing: ${missing.length}`);
  console.log(`- Errors: ${errors.length}\n`);

  // Persist results to JSON
  const outputPath = join(process.cwd(), "data", "skill-discovery-status.json");
  const output = {
    generatedAt: new Date().toISOString(),
    ok_with_jobs: okWithJobs,
    ok_empty: okEmpty,
    missing: missing,
    errors: errors,
  };

  writeFileSync(outputPath, JSON.stringify(output, null, 2), "utf-8");
  console.log(`✅ Results persisted to: ${outputPath}\n`);
})();

