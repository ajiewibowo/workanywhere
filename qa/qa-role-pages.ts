// qa/qa-role-pages.ts
import fetch from "node-fetch";

const BASE_URL =
  process.env.QA_BASE_URL || "http://localhost:3000";

const TEST_ROLES = [
  "software-engineer",
  "data-analyst",
  "project-manager"
];

async function testRole(slug: string) {
  const url = `${BASE_URL}/remote-jobs/${slug}`;
  console.log(`\n[QA] Testing role page → ${url}`);
  
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": "WA-PRO-QA-Bot/1.0" },
    });

    if (!res.ok) {
      console.error(`❌ HTTP ${res.status} for ${slug}`);
      return;
    }

    const html = await res.text();

    if (html.includes("hydration") || html.includes("Hydration failed")) {
      console.error(`❌ Hydration error detected on ${slug}`);
    } else {
      console.log(`✅ No hydration issues for ${slug}`);
    }

    if (!html.includes("FAQ")) console.warn(`⚠️ FAQ block missing: ${slug}`);
    if (!html.includes("Market Signals")) console.warn(`⚠️ Market Signals missing: ${slug}`);
    if (!html.includes("Skill Insights")) console.warn(`⚠️ Skill Insights missing: ${slug}`);

    console.log(`✅ Completed QA for: ${slug}`);

  } catch (err) {
    console.error(`[QA ERROR] ${slug}:`, err);
  }
}

async function run() {
  console.log(`🚀 Running Quick QA for 3 role pages on: ${BASE_URL}`);
  for (const slug of TEST_ROLES) {
    await testRole(slug);
  }
  console.log("\n🎉 QA Done.");
}

run();
