// scripts/prewarm.ts

import "dotenv/config";
import { prewarmAllRoles } from "@/lib/programmatic/slots/prewarm";

console.log("DEBUG ENV:", {
    url: process.env.SUPABASE_URL,
    key: process.env.SUPABASE_SERVICE_ROLE_KEY?.slice(0, 6) + "..."
  });

async function main() {
  console.log("🔥 Starting prewarm...");
  await prewarmAllRoles();
  console.log("✅ Prewarm completed!");
}

main().catch((err) => {
  console.error("❌ Prewarm failed:", err);
  process.exit(1);
});
