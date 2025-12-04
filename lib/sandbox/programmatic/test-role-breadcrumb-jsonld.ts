// lib/sandbox/programmatic/test-role-breadcrumb-jsonld.ts

import {
  buildRoleBreadcrumbJsonLd,
  stringifyRoleBreadcrumbJsonLd,
} from "@/lib/programmatic/seo/role-breadcrumb-jsonld";

function logBreadcrumb(slug: string, title: string) {
  const obj = buildRoleBreadcrumbJsonLd({ slug, title });
  const json = stringifyRoleBreadcrumbJsonLd({ slug, title });

  // Pretty print dikit biar enak dibaca
  console.log(`\n=== ${title} (${slug}) ===`);
  console.log(JSON.stringify(obj, null, 2));
  console.log("\nRaw string:");
  console.log(json);
}

async function main() {
  logBreadcrumb("frontend-developer", "Frontend Developer");
  logBreadcrumb("backend-developer", "Backend Developer");
  logBreadcrumb("ai-engineer", "AI Engineer");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
