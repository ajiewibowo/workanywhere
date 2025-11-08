// Usage:
// 1) Ensure env: NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
// 2) Run: npx tsx scripts/sync-wwr-companies-from-jobs.ts
//    or via package.json: "sync:wwr-companies": "tsx scripts/sync-wwr-companies-from-jobs.ts"
//
// Idempotent: safe to run multiple times without creating duplicate companies

import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });
import { createClient, SupabaseClient } from "@supabase/supabase-js";

/**
 * Slugify helper function:
 * - lower-case
 * - remove accent
 * - replace non-alphanumeric with -
 * - trim - at start/end
 * - limit around 80 characters
 */
function slugify(name: string): string {
  return name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "") // Remove accents
    .replace(/[^a-z0-9]+/g, "-") // Replace non-alphanumeric with -
    .replace(/^-+|-+$/g, "") // Trim - at start/end
    .replace(/-{2,}/g, "-") // Replace multiple - with single -
    .substring(0, 80) // Limit to 80 characters
    .replace(/-+$/, ""); // Remove trailing - after substring
}

type CompanyRow = {
  id: string;
  name: string;
  slug: string;
  [key: string]: unknown;
};

function normalizeCompanyName(name: string): string {
  return name.trim();
}

async function findOrCreateWwrCompany(
  supabase: SupabaseClient<any>,
  rawName: string
): Promise<{ company: CompanyRow; reused: boolean }> {
  const name = normalizeCompanyName(rawName);
  const slug = slugify(name);

  // 1) Coba cari BY SLUG dulu (paling aman, tidak tergantung karakter aneh di nama)
  const { data: bySlug, error: bySlugError } = await supabase
    .from("companies")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();

  if (bySlugError) {
    console.error(
      `Error querying company by slug "${slug}" for "${name}":`,
      bySlugError.message
    );
  }

  if (bySlug) {
    return { company: bySlug as CompanyRow, reused: true };
  }

  // 2) Opsional: coba cari BY NAME (ilike) tapi tanpa koma / pipe yang bikin parse kacau
  const normalizedNameForLike = name.replace(/[|,]+/g, " ").trim();

  if (normalizedNameForLike.length > 0) {
    const { data: byName, error: byNameError } = await supabase
      .from("companies")
      .select("*")
      .ilike("name", normalizedNameForLike);

    if (byNameError) {
      console.error(
        `Error querying company by name "${name}":`,
        byNameError.message
      );
    }

    if (byName && byName.length > 0) {
      return { company: byName[0] as CompanyRow, reused: true };
    }
  }

  // 3) Insert baru, dengan handling duplicate slug (code 23505)
  const { data: inserted, error: insertError } = await supabase
    .from("companies")
    .insert({
      name,
      slug,
    })
    .select("*")
    .single();

  if (insertError) {
    // Kalau duplicate slug, reuse existing row by slug
    if ((insertError as any).code === "23505") {
      console.warn(
        `Slug "${slug}" already exists when inserting "${name}", reusing existing row`
      );

      const { data: existing, error: afterDupError } = await supabase
        .from("companies")
        .select("*")
        .eq("slug", slug)
        .maybeSingle();

      if (afterDupError) {
        throw afterDupError;
      }

      if (!existing) {
        // fallback: log dan lempar error asli kalau ternyata nggak ketemu juga
        console.error(
          `Duplicate slug "${slug}" for "${name}" but no existing row found after retry.`
        );
        throw insertError;
      }

      return { company: existing as CompanyRow, reused: true };
    }

    throw insertError;
  }

  if (!inserted) {
    throw new Error(`Failed to create company "${name}"`);
  }

  return { company: inserted as CompanyRow, reused: false };
}

export async function syncWwrCompanies(): Promise<void> {
  // Validate environment variables
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceKey) {
    const missing = [];
    if (!supabaseUrl) missing.push("NEXT_PUBLIC_SUPABASE_URL");
    if (!serviceKey) missing.push("SUPABASE_SERVICE_ROLE_KEY");
    throw new Error(`Missing required environment variables: ${missing.join(", ")}`);
  }

  // Initialize Supabase client with service role key
  const supabase = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false },
  });

  // Query for WWR jobs with missing company_id
  // Exclude NULL, empty, and "Unknown Company" (case-insensitive)
  const { data: jobs, error } = await supabase
    .from("jobs")
    .select("id, company, source, company_id, created_at")
    .eq("source", "wwr")
    .is("company_id", null)
    .not("company", "is", null)
    .not("company", "ilike", "unknown company")
    .order("created_at", { ascending: true });

  if (error) {
    console.error("❌ Error fetching jobs:", error.message);
    throw new Error(`Error fetching jobs: ${error.message}`);
  }

  if (!jobs || jobs.length === 0) {
    console.log("✅ No WWR jobs with missing company_id found. Nothing to sync.");
    return;
  }

  // Group jobs by company name for efficient processing
  type JobRow = {
    id: string;
    company: string | null;
    source: string;
    company_id: string | null;
    created_at: string;
  };
  const jobsByCompany = new Map<string, JobRow[]>();
  for (const job of jobs) {
    const safeName = (job.company ?? "").trim();
    // Skip empty names or "Unknown Company" (case-insensitive)
    if (!safeName || safeName.toLowerCase() === "unknown company") continue;

    if (!jobsByCompany.has(safeName)) {
      jobsByCompany.set(safeName, []);
    }
    jobsByCompany.get(safeName)!.push(job);
  }

  console.log(`📊 Found ${jobsByCompany.size} unique WWR companies to sync\n`);

  let newCompaniesCount = 0;
  let reusedCompaniesCount = 0;
  let totalJobsLinked = 0;

  // Process each company
  for (const [companyName, jobsForCompany] of jobsByCompany.entries()) {
    const safeName = normalizeCompanyName(companyName);
    // Skip empty names or "Unknown Company" (case-insensitive)
    if (!safeName || safeName.toLowerCase() === "unknown company") continue;

    try {
      const { company, reused } = await findOrCreateWwrCompany(
        supabase,
        safeName
      );

      // Update all jobs with this company name
      const { data: updatedJobs, error: updateError } = await supabase
        .from("jobs")
        .update({ company_id: company.id })
        .eq("source", "wwr")
        .is("company_id", null)
        .eq("company", safeName)
        .select("id");

      if (updateError) {
        console.error(
          `❌ Error linking WWR jobs for company "${safeName}" (company_id = ${company.id}):`,
          updateError.message
        );
        continue;
      }

      const linkedCount = updatedJobs?.length ?? 0;
      totalJobsLinked += linkedCount;

      if (reused) {
        reusedCompaniesCount++;
        console.log(
          `♻️  Reusing existing company row: ${company.name} (id: ${company.id})`
        );
      } else {
        newCompaniesCount++;
        console.log(
          `✅ Created new company row: ${company.name} (id: ${company.id})`
        );
      }

      console.log(
        `🔗 Linked ${linkedCount} WWR job(s) to company "${company.name}"\n`
      );
    } catch (err: any) {
      console.error(
        `❌ Fatal error handling company "${safeName}" in WWR sync:`,
        err?.message ?? err
      );
      continue;
    }
  }

  // Print summary
  console.log("📊 WWR sync summary");
  console.log(`   • New companies created: ${newCompaniesCount}`);
  console.log(`   • Existing companies reused: ${reusedCompaniesCount}`);
  console.log(`   • WWR jobs linked: ${totalJobsLinked}`);
  console.log("✅ Done syncing WWR companies.");
}

if (require.main === module) {
  syncWwrCompanies()
    .then(() => {
      console.log("✅ sync-wwr-companies-from-jobs.ts finished");
      process.exit(0);
    })
    .catch((err) => {
      console.error("❌ sync-wwr-companies-from-jobs.ts failed:", err);
      process.exit(1);
    });
}

