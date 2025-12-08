// lib/programmatic/enrichment/phase29-orchestrator-hook.ts

import { buildRelatedRolesBlock } from "./phase29-related-roles";

export function runPhase29InternalLinks({ slug, originalMarkdown }: {
  slug: string;
  originalMarkdown: string;
}) {
  const diagnostics: string[] = [];

  const { markdown: relatedMd, diagnostics: diag2 } =
    buildRelatedRolesBlock(slug);

  diagnostics.push(...diag2);

  if (!relatedMd.trim()) {
    return { markdown: originalMarkdown, diagnostics };
  }

  let output = originalMarkdown;

  // Prefer insert BEFORE Market Facts
  if (output.includes("## Market Facts")) {
    output = output.replace(
      "## Market Facts",
      `${relatedMd}\n## Market Facts`
    );
    diagnostics.push("phase29:insert:before-market-facts");
  } else if (output.includes("## FAQ")) {
    // fallback insert BEFORE FAQ
    output = output.replace(
      "## FAQ",
      `${relatedMd}\n## FAQ`
    );
    diagnostics.push("phase29:insert:before-faq");
  } else {
    // worst-case append to bottom
    output += `\n\n${relatedMd}`;
    diagnostics.push("phase29:append");
  }

  diagnostics.push("phase29:complete");

  return { markdown: output, diagnostics };
}
