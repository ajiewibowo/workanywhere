import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });
import { createClient } from "@supabase/supabase-js";

async function cleanupHimalayas() {
  console.log("🧹 Deleting all Himalayas jobs...");

  // Validate environment variables
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceKey) {
    const missing = [];
    if (!supabaseUrl) missing.push("NEXT_PUBLIC_SUPABASE_URL");
    if (!serviceKey) missing.push("SUPABASE_SERVICE_ROLE_KEY");
    throw new Error(`Missing required environment variables: ${missing.join(", ")}`);
  }

  const supabase = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false },
  });

  // First, get count of Himalayas jobs
  const { count: countBefore } = await supabase
    .from("jobs")
    .select("*", { count: "exact", head: true })
    .eq("source", "himalayas");

  console.log(`📊 Found ${countBefore ?? 0} Himalayas job(s) to delete`);

  if (countBefore === 0) {
    console.log("✅ No Himalayas jobs to delete.");
    return;
  }

  // Delete all Himalayas jobs
  const { error, data } = await supabase
    .from("jobs")
    .delete()
    .eq("source", "himalayas")
    .select();

  if (error) {
    console.error("❌ Error deleting Himalayas jobs:", error);
    throw error;
  }

  console.log(`✅ Deleted ${data?.length ?? 0} Himalayas job(s).`);
}

if (require.main === module) {
  cleanupHimalayas()
    .then(() => {
      console.log("✅ cleanup-himalayas.ts finished");
      process.exit(0);
    })
    .catch((err) => {
      console.error("❌ cleanup-himalayas.ts failed:", err);
      process.exit(1);
    });
}

export { cleanupHimalayas };

