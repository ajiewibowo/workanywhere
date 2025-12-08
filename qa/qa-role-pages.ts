// qa/qa-role-pages.ts
// MODE: server-only
// Quick QA checker untuk 10 slug (SSR + basic content check)

import fetch from "node-fetch";

const BASE = "http://localhost:3000/remote-jobs";

const SLUGS = [
  "backend-developer",
  "frontend-developer",
  "full-stack-developer",
  "product-manager",
  "ui-ux-designer",
  "ios-developer",
  "data-engineer",
  "qa-engineer",
  "devops-engineer",
  "software-engineer",
];

function contains(html: string, text: string) {
  return html.toLowerCase().includes(text.toLowerCase());
}

async function checkSlug(slug: string) {
  const url = `${BASE}/${slug}`;
  console.log(`\n🔍 Checking: ${url}`);

  try {
    const res = await fetch(url);
    const html = await res.text();

    console.log(`Status: ${res.status}`);

    if (res.status !== 200) {
      console.log("❌ SSR error");
      return;
    }

    // Minimal markers from insights + SEO blocks
    const ok =
      contains(html, "key skills") ||
      contains(html, "salary") ||
      contains(html, "faq");

    if (!ok) {
      console.log("⚠️  Missing expected content markers");
    } else {
      console.log("✅ Content OK");
    }

    // Look for error patterns
    // ❗ QA lama terlalu sensi (undefined/hydration/fail)
    // ❗ Kita ganti ke pola yang *beneran* fatal saja:
    const errorPatterns = [
      "ReferenceError",
      "TypeError",
      "Hydration failed",                      // Next.js hydration error
      "expected server html to contain",       // mismatch SSR → CSR
      "text content did not match",            // mismatch SSR vs CSR
      "Cannot read property",                  // crash di runtime
      "Cannot access property",                // null/undefined access
      "is not a function",                     // typical JS runtime issue
    ];

    const foundErrors = errorPatterns.filter((p) =>
      html.toLowerCase().includes(p.toLowerCase())
    );

    if (foundErrors.length > 0) {
      console.log("⚠️  Possible real error detected:", foundErrors.join(", "));
    } else {
      console.log("✅ No known critical errors");
    }
  } catch (err) {
    console.log("❌ Fetch error:", err);
  }
}

(async () => {
  console.log("🚀 Running QA for 10 slugs...");
  for (const slug of SLUGS) {
    await checkSlug(slug);
  }
  console.log("\n🎉 QA DONE");
})();
