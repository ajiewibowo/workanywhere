// lib/programmatic/enrichment/phase29-related-roles.ts

import { getRelatedRoles } from "@/lib/programmatic/data/role-graph";

export function buildRelatedRolesBlock(slug: string) {
  const related = getRelatedRoles(slug);

  const diagnostics: string[] = [];

  if (!related.length) {
    diagnostics.push("related-roles:none");
    return {
      markdown: "",
      diagnostics,
    };
  }

  diagnostics.push(`related-roles:count:${related.length}`);

  const md = [
    "## Related Roles",
    "",
    ...related.map(
      (r) => `- [${humanize(r)}](/${r})`
    ),
    "",
  ].join("\n");

  return {
    markdown: md,
    diagnostics,
  };
}

function humanize(slug: string): string {
  return slug
    .replace(/-/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}
