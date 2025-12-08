// lib/programmatic/data/load-programmatic-role-draft.ts
// Helper untuk load draft role markdown + context untuk QA/testing

import { getRoleConfig } from "@/lib/programmatic/role-factory/RoleFactory";
import { evaluateRewrite } from "@/lib/programmatic/agent/evaluator";
import { getRolePageSample } from "@/lib/programmatic/data/sample-role";

export interface LoadProgrammaticRoleDraftResult {
  markdown: string;
  context: {
    slug: string;
    [key: string]: any;
  };
  baselineEvaluation?: {
    overall_score?: number;
    [key: string]: any;
  };
}

/**
 * Load programmatic role draft untuk QA/testing
 *
 * Priority:
 * 1. Use sample content jika tersedia
 * 2. Generate basic markdown dari role config
 * 3. Fallback ke generic template
 */
export async function loadProgrammaticRoleDraft(
  slug: string
): Promise<LoadProgrammaticRoleDraftResult> {
  const roleConfig = getRoleConfig(slug);

  // Try to get sample content first
  const sample = await getRolePageSample();
  let markdown = sample?.content ?? "";

  // If sample exists and matches slug, use it
  if (sample && sample.slug === slug) {
    markdown = sample.content;
  } else if (roleConfig) {
    // Generate basic markdown from role config
    markdown = generateBasicMarkdownFromConfig(roleConfig);
  } else {
    // Fallback generic template
    markdown = generateGenericMarkdown(slug);
  }

  // Get baseline evaluation (optional, can be null)
  let baselineEvaluation: LoadProgrammaticRoleDraftResult["baselineEvaluation"] | undefined;
  try {
    // Use a simple baseline - evaluate against itself or empty
    // In real scenario, this would load from database
    baselineEvaluation = {
      overall_score: 0, // Start at 0, will be improved by loop
    };
  } catch {
    // Ignore errors, baselineEvaluation can be undefined
  }

  return {
    markdown,
    context: {
      slug,
      roleConfig,
    },
    baselineEvaluation,
  };
}

/**
 * Generate basic markdown from role config
 */
function generateBasicMarkdownFromConfig(config: {
  title: string;
  slug: string;
  seoDescription?: string;
}): string {
  return `# ${config.title}

## Overview
${config.seoDescription ?? `Explore remote ${config.title} opportunities from global companies.`}

## Key Responsibilities
- Work remotely with distributed teams
- Collaborate on projects
- Deliver high-quality results

## Required Skills
- Relevant technical skills
- Communication skills
- Remote work experience

## Benefits
Remote work offers flexibility, work-life balance, and the ability to work from anywhere.
`;
}

/**
 * Generate generic markdown template
 */
function generateGenericMarkdown(slug: string): string {
  const title = slug
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");

  return `# ${title}

## Overview
This is a remote ${title} role.

## Key Responsibilities
- Work remotely
- Collaborate with teams
- Deliver results

## Required Skills
- Relevant skills
- Communication
- Remote work experience

## Benefits
Remote work offers flexibility and work-life balance.
`;
}

