// Quick test untuk validasi JSON-LD output v2
import { buildRoleJsonLd } from "@/lib/programmatic/seo/role-jsonld";

// Test 3 roles with v2 schema
const testRoles = [
  {
    slug: "frontend-developer",
    roleName: "Frontend Developer",
    summary: "Remote Frontend Developer jobs working with React, TypeScript, and modern UI frameworks.",
    skills: ["react", "typescript", "next.js"],
    metrics: {
      salaryLow: 80000,
      salaryHigh: 150000,
      salaryMedian: 115000,
      activeRoles: 1200,
      jobsLast30d: 45,
      remoteStatus: "Fully Remote",
      trendLabel: "High Demand",
    },
    jobs: [],
  },
  {
    slug: "backend-developer",
    roleName: "Backend Developer",
    summary: "Remote Backend Developer jobs building APIs and scalable services.",
    skills: ["node", "api", "microservices"],
    metrics: {
      salaryLow: 90000,
      salaryHigh: 160000,
      salaryMedian: 125000,
      activeRoles: 1500,
      jobsLast30d: 52,
      remoteStatus: "Fully Remote",
      trendLabel: "High Demand",
    },
    jobs: [],
  },
  {
    slug: "ai-engineer",
    roleName: "AI Engineer",
    summary: "Remote AI Engineer jobs working with machine learning and LLMs.",
    skills: ["python", "tensorflow", "pytorch"],
    metrics: {
      salaryLow: 120000,
      salaryHigh: 200000,
      salaryMedian: 160000,
      activeRoles: 800,
      jobsLast30d: 38,
      remoteStatus: "Fully Remote",
      trendLabel: "High Demand",
    },
    jobs: [],
  },
];

console.log("=== JSON-LD Schema v2 Test ===\n");

for (const role of testRoles) {
  console.log(`\n📋 ${role.roleName} (${role.slug})`);
  console.log("─".repeat(60));

  const jsonLd = buildRoleJsonLd(role);
  const parsed = JSON.parse(jsonLd);

  console.log(jsonLd);
  console.log("\n✅ Valid JSON");
  console.log(`✅ Contains ${parsed["@graph"].length} entities`);
}

console.log("\n=== Test Completed ===");
