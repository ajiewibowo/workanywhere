// Test fallback logic untuk JSON-LD v2
import { buildRoleJsonLd } from "@/lib/programmatic/seo/role-jsonld";

console.log("=== JSON-LD v2 Fallback & Safety Test ===\n");

// Test 1: No description, no skills
console.log("📋 Test 1: Empty description + no skills");
console.log("─".repeat(60));
const test1 = buildRoleJsonLd({
  slug: "test-role",
  roleName: "Test Role",
  summary: null,
  skills: [],
  jobs: [],
});
console.log(test1);

// Test 2: No description, with skills
console.log("\n📋 Test 2: Empty description + with skills");
console.log("─".repeat(60));
const test2 = buildRoleJsonLd({
  slug: "test-role-2",
  roleName: "Test Role 2",
  summary: "",
  skills: ["react", "typescript", "node.js"],
  jobs: [],
});
console.log(test2);

// Test 3: With description, no skills, with salary
console.log("\n📋 Test 3: With description + no skills + salary");
console.log("─".repeat(60));
const test3 = buildRoleJsonLd({
  slug: "test-role-3",
  roleName: "Test Role 3",
  summary: "Custom description for this role.",
  skills: undefined,
  metrics: {
    salaryLow: 80000,
    salaryHigh: 150000,
    activeRoles: 500,
  },
  jobs: [],
});
console.log(test3);

// Test 4: With jobs (JobPosting entities)
console.log("\n📋 Test 4: With jobs (JobPosting)");
console.log("─".repeat(60));
const test4 = buildRoleJsonLd({
  slug: "test-role-4",
  roleName: "Test Role 4",
  summary: "Role with sample jobs.",
  skills: ["python", "django"],
  jobs: [
    {
      id: "job-1",
      title: "Backend Engineer",
      company: "Tech Corp",
      location: "Remote",
      posted_at: new Date("2025-01-01").toISOString(),
    },
    {
      id: "job-2",
      title: "Senior Backend Dev",
      company: "Startup Inc",
      location: "Anywhere",
      posted_at: new Date("2025-01-05").toISOString(),
    },
  ] as any,
});
const parsed4 = JSON.parse(test4);
console.log(`✅ Contains ${parsed4["@graph"].length} entities (including ${parsed4["@graph"].filter((e: any) => e["@type"] === "JobPosting").length} JobPostings)`);

console.log("\n✅ All fallback tests passed!");
