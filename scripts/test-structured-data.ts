import { generateGuideSchemas } from "../lib/seo/generateGuideSchemas";
import { extractHeadings } from "../lib/guides/extractHeadings";

// Sample test data
const testContent = `
## What is Remote Work?

Remote work is the practice of working from outside a traditional office environment.

## Why Choose Remote Work?

Remote work offers flexibility and work-life balance.

## How to Find Remote Jobs

Start by using job boards and networking.
`;

const headings = extractHeadings(testContent);
const schemas = generateGuideSchemas({
  slug: "test-guide",
  title: "Test Guide Title",
  description: "Test guide description",
  publishedAt: "2025-01-01",
  updatedAt: "2025-01-15",
  headings,
});

console.log("Generated Schemas:");
console.log(JSON.stringify(schemas, null, 2));
console.log("\n\nNumber of schemas:", schemas.length);
console.log("Schema types:", schemas.map((s: any) => s["@type"]).join(", "));
