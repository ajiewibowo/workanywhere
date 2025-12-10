// cli/env.ts
import path from "node:path";
import dotenv from "dotenv";

const rootDir = path.resolve(__dirname, "..");

// 1) Load .env.local (Next.js style)
dotenv.config({ path: path.join(rootDir, ".env.local") });

// 2) Optional: juga load .env kalau ada
dotenv.config({ path: path.join(rootDir, ".env") });

// Debug sementara (boleh dihapus nanti)
console.log("[cli/env] SUPABASE_URL:", process.env.SUPABASE_URL);
console.log(
  "[cli/env] SERVICE_ROLE_KEY exists?",
  Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY)
);
