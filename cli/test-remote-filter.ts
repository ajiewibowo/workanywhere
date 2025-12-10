// cli/test-remote-filter.ts
import dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

async function main() {
  // Dynamic import to ensure dotenv loads first
  const { supabaseAdmin } = await import("@/lib/supabase/admin");
  const { normalizeRoleSlugV2 } = await import(
    "@/lib/programmatic/utils/normalize-role-slug"
  );
  const { isRemoteEligible } = await import(
    "@/lib/programmatic/filters/remote-role-filter"
  );

  console.log("=== TEST REMOTE ROLE FILTER v1 ===");

  const { data, error } = await supabaseAdmin
    .from("jobs")
    .select("title")
    .not("title", "is", null)
    .limit(100);

  if (error) {
    console.error("[REMOTE_FILTER_TEST] Error querying jobs", error);
    return;
  }

  const titles = (data ?? [])
    .map((row) => row.title as string | null)
    .filter(Boolean) as string[];

  titles.forEach((title, idx) => {
    const eligible = isRemoteEligible(title);
    const slug = normalizeRoleSlugV2(title);

    console.log(
      `${idx + 1}. title="${title}"\n   slug="${slug}"\n   eligible=${eligible}\n`
    );
  });

  console.log("[REMOTE_FILTER_TEST] Done.");
}

main();
