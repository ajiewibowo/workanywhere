import fetch from "node-fetch";

/**
 * 🔒 SOURCE OF TRUTH
 * ISI DARI CANONICAL ROLE SET v1 (±50)
 * Manual. Ajie-approved.
 */
const ROLE_SLUGS = [
    // Engineering / Tech
    "software-engineer",
    "frontend-engineer",
    "backend-engineer",
    "full-stack-engineer",
    "mobile-developer",
    "ios-developer",
    "android-developer",
    "devops-engineer",
    "site-reliability-engineer",
    "cloud-engineer",
    "data-engineer",
    "machine-learning-engineer",
    "ai-engineer",
    "qa-engineer",
    "test-automation-engineer",
    "security-engineer",
  
    // Data & Analytics
    "data-analyst",
    "business-analyst",
    "data-scientist",
    "analytics-engineer",
    "business-intelligence-analyst",
  
    // Product & Design
    "product-manager",
    "technical-product-manager",
    "project-manager",
    "program-manager",
    "ui-ux-designer",
    "product-designer",
    "ux-researcher",
  
    // Marketing & Growth
    "digital-marketer",
    "growth-marketer",
    "performance-marketer",
    "seo-specialist",
    "content-marketer",
    "social-media-manager",
    "email-marketer",
  
    // Business, Sales & Ops
    "operations-manager",
    "customer-success-manager",
    "account-manager",
    "sales-manager",
    "business-development-manager",
    "revenue-operations-manager",
    "partnerships-manager",
    "sales-operations-manager",
  
    // Support & Admin
    "customer-support-specialist",
    "technical-support-engineer",
    "virtual-assistant",
    "executive-assistant",
  
    // Finance & People
    "financial-analyst",
    "accountant",
    "technical-recruiter",
  ];

const BASE_URL = "https://www.workanywhere.pro";
const UA = "WAProQA/1.0";

async function run() {
  let failed = false;

  console.log(`ℹ️ QA ${ROLE_SLUGS.length} role pages...\n`);

  for (const slug of ROLE_SLUGS) {
    const url = `${BASE_URL}/remote-jobs/${slug}`;

    let res;
    try {
      res = await fetch(url, {
        headers: { "User-Agent": UA },
        redirect: "manual",
      });
    } catch (e) {
      console.error(`❌ ${slug} → fetch error`);
      failed = true;
      continue;
    }

    if (res.status !== 200) {
      console.error(`❌ ${slug} → status ${res.status}`);
      failed = true;
      continue;
    }

    const html = await res.text();

    // Heuristics KISS buat bedain Role Page vs Aggregation
    const looksLikeAggregation =
      html.includes("Job Results") ||
      html.includes("page/2") ||
      html.includes("Pagination");

    const looksLikeRole =
      html.includes("Role Overview") ||
      html.includes("Market Signals") ||
      html.includes("Key Skills");

    if (looksLikeAggregation || !looksLikeRole) {
      console.error(`❌ ${slug} → wrong layout (aggregation / fallback)`);
      failed = true;
    } else {
      console.log(`✅ ${slug} OK`);
    }
  }

  console.log("");
  if (failed) {
    console.error("❌ ROLE PAGE QA FAILED");
    // Hindari crash Windows (tsx)
    return;
  } else {
    console.log("🎉 ALL ROLE PAGES OK");
  }
}

run();
