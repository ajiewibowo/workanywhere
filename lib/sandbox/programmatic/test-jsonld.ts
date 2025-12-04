// Quick test untuk validasi JSON-LD output
import { stringifyRoleJsonLd } from "@/lib/programmatic/seo/role-jsonld";
import roleSemanticData from "@/lib/programmatic/data/role-semantic.json";

// Test 3 roles
const testRoles = [
  {
    slug: "frontend-developer",
    title: "Frontend Developer",
    description: "Remote Frontend Developer jobs working with React, TypeScript, and modern UI frameworks.",
    skills: ["react", "typescript", "next.js"],
  },
  {
    slug: "backend-developer",
    title: "Backend Developer",
    description: "Remote Backend Developer jobs building APIs and scalable services.",
    skills: ["node", "api", "microservices"],
  },
  {
    slug: "ai-engineer",
    title: "AI Engineer",
    description: "Remote AI Engineer jobs working with machine learning and LLMs.",
    skills: ["python", "tensorflow", "pytorch"],
  },
];

console.log("=== JSON-LD Schema Test ===\n");

for (const role of testRoles) {
  console.log(`\n📋 ${role.title} (${role.slug})`);
  console.log("─".repeat(60));

  const jsonLd = stringifyRoleJsonLd(role);
  const parsed = JSON.parse(jsonLd);

  console.log(JSON.stringify(parsed, null, 2));
  console.log("\n✅ Valid JSON");
}

console.log("\n=== Test Completed ===");
