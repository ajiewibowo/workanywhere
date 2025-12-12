const SITEMAP_URL = "https://www.workanywhere.pro/sitemap-remote-jobs.xml";

const headers = {
    "User-Agent": "WAProQA",
  };
  

async function main() {
  const res = await fetch(SITEMAP_URL, { headers });

  if (!res.ok) {
    console.error(`❌ Failed to fetch sitemap: ${res.status}`);
    process.exit(1);
  }

  const xml = await res.text();
  const urls = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map(m => m[1]);

  console.log(`ℹ️ Total URLs in sitemap: ${urls.length}`);

  // ❌ Pagination must NOT exist
  const paginationUrls = urls.filter(u => u.includes("/page/"));
  if (paginationUrls.length > 0) {
    console.error("❌ Pagination URLs found in sitemap:");
    paginationUrls.slice(0, 5).forEach(u => console.error(`  - ${u}`));
    process.exit(1);
  }
  console.log("✅ No pagination URLs in sitemap");

  const expectedSamples = [
    "/remote-jobs/software-engineer",
    "/remote-jobs/javascript",
  ];

  for (const path of expectedSamples) {
    const found = urls.some(u => u.endsWith(path));
    if (!found) {
      console.error(`❌ Missing expected URL in sitemap: ${path}`);
      process.exit(1);
    }
    console.log(`✅ Found in sitemap: ${path}`);
  }

  console.log("🎉 Sitemap sanity check PASSED");
}

main().catch(err => {
  console.error("❌ Unexpected error:", err);
  process.exit(1);
});
