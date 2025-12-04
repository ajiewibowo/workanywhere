// lib/tools/engine.ts
// Core engine for programmatic tools (v1)
// server-only file

import { toolTemplates } from "./templates/index";

export type ToolDefinition = {
  slug: string;
  name: string;
  description: string;
  instructions?: string[];
  generate: (input: string) => Promise<string | string[]>;
};

export function getToolDefinition(slug: string): ToolDefinition | null {
  return toolTemplates[slug as keyof typeof toolTemplates] ?? null;
}

export function buildToolMetadata(tool: ToolDefinition) {
  return {
    title: `${tool.name} – Free Online Tool`,
    description: tool.description,
    keywords: [
      `${tool.name}`,
      "remote jobs",
      "career tools",
      "WorkAnywhere.pro",
    ],
  };
}

export function buildToolSchema(tool: ToolDefinition) {
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "name": tool.name,
    "applicationCategory": "WebApplication",
    "operatingSystem": "All",
    "description": tool.description,
    "url": `https://www.workanywhere.pro/tools/${tool.slug}`,
  };
}
