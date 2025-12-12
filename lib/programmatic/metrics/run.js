#!/usr/bin/env node

// Load environment variables FIRST
// Try .env.local first (Next.js convention), then fall back to .env
const dotenv = require("dotenv");
const path = require("path");
const fs = require("fs");

// Check which env file exists
const envLocalPath = path.join(process.cwd(), ".env.local");
const envPath = path.join(process.cwd(), ".env");

if (fs.existsSync(envLocalPath)) {
  console.log("[METRICS_ENGINE] Loading .env.local");
  dotenv.config({ path: envLocalPath });
} else if (fs.existsSync(envPath)) {
  console.log("[METRICS_ENGINE] Loading .env");
  dotenv.config({ path: envPath });
} else {
  console.error("[METRICS_ENGINE] ERROR: No .env or .env.local file found!");
  process.exit(1);
}

// Verify env vars are loaded
if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
  console.error("[METRICS_ENGINE] ERROR: Missing Supabase env vars!");
  console.error("NEXT_PUBLIC_SUPABASE_URL:", process.env.NEXT_PUBLIC_SUPABASE_URL ? "✓" : "✗");
  console.error("SUPABASE_SERVICE_ROLE_KEY:", process.env.SUPABASE_SERVICE_ROLE_KEY ? "✓" : "✗");
  process.exit(1);
}

console.log("[METRICS_ENGINE] Environment loaded successfully");

// Now spawn tsx with the TypeScript file
const { spawn } = require("child_process");

const tsFile = path.join(__dirname, "runAggregate.ts");
const child = spawn("npx", ["tsx", tsFile], {
  stdio: "inherit",
  shell: true,
  env: process.env, // Pass the loaded env vars
});

child.on("exit", (code) => {
  process.exit(code || 0);
});
