// Test script to verify getCompanyJobCount returns accurate counts
// Run: npx tsx scripts/test-company-job-count.ts

import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

import { createClient } from "@supabase/supabase-js";
import { getCompanyJobCount, getCompanyJobCountsBatch } from "../lib/companies/getCompanyJobCount";

async function testCompanyJobCount() {
  console.log("🧪 Testing Company Job Count Functions\n");

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !supabaseKey) {
    throw new Error("Missing Supabase environment variables");
  }

  const supabase = createClient(supabaseUrl, supabaseKey);

  // Test 1: Get Deel's job count (expected: 238)
  console.log("Test 1: Deel job count");
  console.log("=".repeat(50));

  const deelId = "26eee6be-babc-4ca4-9a92-7f927bbca245";

  // Direct SQL count
  const { count: sqlCount, error: sqlError } = await supabase
    .from("jobs")
    .select("id", { head: true, count: "exact" })
    .eq("company_id", deelId);

  console.log(`SQL COUNT(*):             ${sqlCount ?? "ERROR"}`);
  if (sqlError) {
    console.error("SQL Error:", sqlError);
  }

  // Function count
  const functionCount = await getCompanyJobCount(deelId);
  console.log(`getCompanyJobCount():     ${functionCount}`);

  // Verify they match
  if (sqlCount === functionCount) {
    console.log("✅ PASS: Counts match!\n");
  } else {
    console.log("❌ FAIL: Counts don't match!\n");
  }

  // Test 2: Batch count for multiple companies
  console.log("Test 2: Batch count for top 5 companies");
  console.log("=".repeat(50));

  const { data: topCompanies, error: companiesError } = await supabase
    .from("companies")
    .select("id, name")
    .limit(5);

  if (companiesError || !topCompanies) {
    throw new Error("Failed to fetch companies");
  }

  const companyIds = topCompanies.map((c) => c.id);
  const batchCounts = await getCompanyJobCountsBatch(companyIds);

  for (const company of topCompanies) {
    const batchCount = batchCounts.get(company.id) ?? 0;

    // Verify with direct query
    const { count: directCount } = await supabase
      .from("jobs")
      .select("id", { head: true, count: "exact" })
      .eq("company_id", company.id);

    const match = batchCount === (directCount ?? 0);
    const status = match ? "✅" : "❌";

    console.log(`${status} ${company.name.padEnd(30)} Batch: ${batchCount}, Direct: ${directCount ?? 0}`);
  }

  console.log("\n🎉 Test complete!");
}

testCompanyJobCount().catch((error) => {
  console.error("Test failed:", error);
  process.exit(1);
});
