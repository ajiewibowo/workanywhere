// lib/programmatic/qa/load-role-content.ts
// Loader for REAL role markdown from WA.pro programmatic generator

import { loadProgrammaticRoleDraft } from "@/lib/programmatic/data/load-programmatic-role-draft";

export async function loadRealRoleMarkdown(slug: string) {
  try {
    const roleData = await loadProgrammaticRoleDraft(slug);

    if (!roleData || !roleData.markdown) {
      return {
        markdown: `
## Overview

Content unavailable for role: ${slug}

## Skills

No skill data available.

## FAQ

Q: Missing?

A: Placeholder.
`,

        diagnostics: [`load-role:fallback:${slug}`],
      };
    }

    return {
      markdown: roleData.markdown,
      diagnostics: [`load-role:ok:${slug}`],
    };
  } catch (err: any) {
    return {
      markdown: `
## Overview

Error loading content.

## Skills

Unavailable.

## FAQ

Q: Error?

A: ${err.message}
`,

      diagnostics: [`load-role:error:${slug}:${err.message}`],
    };
  }
}

