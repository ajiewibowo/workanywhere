// lib/tools/templates/keyword-extractor.ts
// Template for Resume Keyword Extractor Tool (v1)

import type { ToolDefinition } from "../engine";

export const keywordExtractor: ToolDefinition = {
  slug: "resume-keyword-extractor",
  name: "AI Resume Keyword Extractor",
  description:
    "Paste your resume text and instantly extract relevant job-related keywords.",
  instructions: [
    "Paste your resume text",
    "We extract key phrases relevant to remote job applications",
  ],
  async generate(input: string) {
    if (!input) return "Please paste your resume text.";

    const text = input.toLowerCase();
    // Keep letters, numbers, and spaces
    const cleaned = text.replace(/[^a-z0-9\s]/g, " ");
    const tokens = cleaned.split(/\s+/).filter(Boolean);

    if (!tokens.length) {
      return "Could not detect any meaningful words in the text.";
    }

    const stopwords = new Set([
      "the",
      "and",
      "with",
      "from",
      "that",
      "this",
      "have",
      "has",
      "for",
      "you",
      "your",
      "they",
      "them",
      "their",
      "our",
      "ours",
      "was",
      "were",
      "will",
      "would",
      "can",
      "could",
      "able",
      "into",
      "within",
      "under",
      "over",
      "about",
      "highly",
      "strong",
      "strongly",
      "summary",
      "professional",
      "experience",
      "skills",
      "responsible",
      "responsibilities",
      "including",
      "knowledge",
      "knowledgeable",
      "years",
      "year",
      "team",
      "teams",
      "good",
      "great",
      "excellent",
      "well",
      "ability",
      "work",
      "working",
      "manage",
      "managed",
      "management",
      "manager",
      "lead",
      "leading",
      "role",
      "roles",
      "company",
      "companies",
      "client",
      "clients",
      "project",
      "projects",
      "task",
      "tasks",
    ]);

    const frequency = new Map<string, number>();

    for (const token of tokens) {
      if (token.length < 4) continue;
      if (stopwords.has(token)) continue;

      const prev = frequency.get(token) ?? 0;
      frequency.set(token, prev + 1);
    }

    const sorted = Array.from(frequency.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([word]) => word);

    if (!sorted.length) {
      return "No strong keywords detected. Try adding more specific skills, tools, and domains to your resume.";
    }

    // Return as plain keywords; UI will render bullet list
    return sorted;
  },
};
