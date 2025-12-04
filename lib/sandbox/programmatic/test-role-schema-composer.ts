// lib/sandbox/programmatic/test-role-schema-composer.ts

import { stringifyRoleSchemaGraphForPage } from "@/lib/programmatic/seo/role-schema-composer";

function logRoleSchemaGraph(
  slug: string,
  title: string,
  skills?: string[]
) {
  const json = stringifyRoleSchemaGraphForPage({
    slug,
    title,
    skills,
    isRemoteNative: true,
  });

  console.log(`\n=== @graph for ${title} (${slug}) ===\n`);
  console.log(json);
}

async function main() {
  logRoleSchemaGraph("frontend-developer", "Frontend Developer", [
    "React",
    "TypeScript",
    "Next.js",
    "CSS",
  ]);
  logRoleSchemaGraph("backend-developer", "Backend Developer", [
    "Node.js",
    "APIs",
    "Databases",
    "Microservices",
  ]);
  logRoleSchemaGraph("ai-engineer", "AI Engineer", [
    "Python",
    "Machine Learning",
    "LLMs",
    "Embeddings",
  ]);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
