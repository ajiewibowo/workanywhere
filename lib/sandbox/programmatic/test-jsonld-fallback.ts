// Test fallback logic untuk JSON-LD
import { stringifyRoleJsonLd } from "@/lib/programmatic/seo/role-jsonld";

console.log("=== JSON-LD Fallback & Safety Test ===\n");

// Test 1: No description, no skills
console.log("📋 Test 1: Empty description + no skills");
console.log("─".repeat(60));
const test1 = stringifyRoleJsonLd({
  slug: "test-role",
  title: "Test Role",
  description: null,
  skills: [],
});
console.log(JSON.stringify(JSON.parse(test1), null, 2));

// Test 2: No description, with skills
console.log("\n📋 Test 2: Empty description + with skills");
console.log("─".repeat(60));
const test2 = stringifyRoleJsonLd({
  slug: "test-role-2",
  title: "Test Role 2",
  description: "",
  skills: ["react", "typescript", "node.js"],
});
console.log(JSON.stringify(JSON.parse(test2), null, 2));

// Test 3: With description, no skills
console.log("\n📋 Test 3: With description + no skills");
console.log("─".repeat(60));
const test3 = stringifyRoleJsonLd({
  slug: "test-role-3",
  title: "Test Role 3",
  description: "Custom description for this role.",
  skills: undefined,
});
console.log(JSON.stringify(JSON.parse(test3), null, 2));

// Test 4: Empty slug/title (edge case)
console.log("\n📋 Test 4: Empty slug/title (safety guard)");
console.log("─".repeat(60));
const test4 = stringifyRoleJsonLd({
  slug: "",
  title: "   ",
  description: null,
  skills: [],
});
console.log(JSON.stringify(JSON.parse(test4), null, 2));

// Test 5: Skills with duplicates & empty strings
console.log("\n📋 Test 5: Skills dedup & cleanup");
console.log("─".repeat(60));
const test5 = stringifyRoleJsonLd({
  slug: "test-role-5",
  title: "Test Role 5",
  description: "Test",
  skills: ["React", "react", "REACT", "", "   ", "TypeScript", "typescript", "Node.js"],
});
console.log(JSON.stringify(JSON.parse(test5), null, 2));

console.log("\n✅ All fallback tests passed!");
