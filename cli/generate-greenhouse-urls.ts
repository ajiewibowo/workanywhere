#!/usr/bin/env tsx
/**
 * Generate Greenhouse board URLs from company list
 * Input: Excel/CSV containing: company_name, company_url
 * Output: greenhouse_sources.json (list of validated ATS sources)
 */

import fs from "fs";
import path from "path";
import axios from "axios";
import * as XLSX from "xlsx";

const INPUT_FILE = process.argv[2];
if (!INPUT_FILE) {
  console.error("Usage: tsx generate-greenhouse-urls.ts <file.xlsx>");
  process.exit(1);
}

// --------------------------------------------------------
// Helpers
// --------------------------------------------------------

function slugifyCompany(nameOrDomain: string): string {
  return nameOrDomain
    .toLowerCase()
    .replace(/https?:\/\//, "")
    .replace(/www\./, "")
    .replace(/\..+$/, "") // remove TLD
    .replace(/[^a-z0-9]+/g, " ") // sanitize
    .trim()
    .replace(/\s+/g, "-");
}

async function checkURL(url: string) {
  try {
    const res = await axios.get(url, { timeout: 7000 });

    // detect validity: page title, job list, etc
    const html = res.data;
    const looksValid =
      html.includes("Greenhouse") ||
      html.includes("boards.greenhouse") ||
      html.includes("Open Positions") ||
      html.includes("jobs");

    return {
      ok: res.status === 200 && looksValid,
      status: res.status,
    };
  } catch (err: any) {
    return {
      ok: false,
      status: err.response?.status || "ERR",
    };
  }
}

// --------------------------------------------------------
// Main
// --------------------------------------------------------

(async () => {
  console.log("📂 Reading input:", INPUT_FILE);

  const workbook = XLSX.readFile(INPUT_FILE);
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  const data: any[] = XLSX.utils.sheet_to_json(sheet);

  const results: any[] = [];

  console.log(`🔍 Loaded ${data.length} companies…`);
  console.log("🚀 Testing Greenhouse URLs…\n");

  for (const row of data) {
    const companyName = row.company_name || row.Company || "";
    const companyURL = row.company_url || row.Website || "";

    if (!companyName) continue;

    // Priority slug: domain → fallback company name
    const baseForSlug = companyURL || companyName;
    const slug = slugifyCompany(baseForSlug);

    const urlUS = `https://boards.greenhouse.io/${slug}`;
    const urlEU = `https://boards.eu.greenhouse.io/${slug}`;

    console.log(`→ ${companyName}`);
    console.log(`   US: ${urlUS}`);
    console.log(`   EU: ${urlEU}`);

    // Test US
    const testUS = await checkURL(urlUS);
    if (testUS.ok) {
      console.log("   ✅ Found (US)\n");
      results.push({
        company_name: companyName,
        company_url: companyURL,
        slug,
        ats: "greenhouse",
        board_url: urlUS,
        region: "us",
        validated: true,
      });
      continue;
    }

    // Test EU
    const testEU = await checkURL(urlEU);
    if (testEU.ok) {
      console.log("   ✅ Found (EU)\n");
      results.push({
        company_name: companyName,
        company_url: companyURL,
        slug,
        ats: "greenhouse",
        board_url: urlEU,
        region: "eu",
        validated: true,
      });
      continue;
    }

    console.log("   ❌ No valid board found\n");
    results.push({
      company_name: companyName,
      company_url: companyURL,
      slug,
      ats: "greenhouse",
      board_url: null,
      validated: false,
    });
  }

  // Save JSON
  const outPath = path.join(process.cwd(), "greenhouse_sources.json");
  fs.writeFileSync(outPath, JSON.stringify(results, null, 2));

  console.log("🎉 DONE!");
  console.log(`Saved → ${outPath}`);
})();
