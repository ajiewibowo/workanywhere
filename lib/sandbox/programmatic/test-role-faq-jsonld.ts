// lib/sandbox/programmatic/test-role-faq-jsonld.ts

import {
  buildRoleFaqJsonLd,
  stringifyRoleFaqJsonLd,
} from "@/lib/programmatic/seo/role-faq-jsonld";

function logFaq(title: string, skills?: string[]) {
  const obj = buildRoleFaqJsonLd({ title, skills, isRemoteNative: true });
  const json = stringifyRoleFaqJsonLd({ title, skills, isRemoteNative: true });

  console.log(`\n=== FAQ: ${title} ===`);
  console.log(JSON.stringify(obj, null, 2));
  console.log("\nRaw string:");
  console.log(json);
}

async function main() {
  logFaq("Frontend Developer", ["React", "TypeScript", "Next.js", "CSS"]);
  logFaq("Backend Developer", ["Node.js", "APIs", "Databases", "Microservices"]);
  logFaq("AI Engineer", ["Python", "Machine Learning", "LLMs", "Embeddings"]);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
