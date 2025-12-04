// lib/tools/templates/normalizer.ts
// Template for Job Title Normalizer Tool (v1)

import type { ToolDefinition } from "../engine";

export const jobTitleNormalizer: ToolDefinition = {
  slug: "job-title-normalizer",
  name: "Remote Job Title Normalizer",
  description:
    "Normalize any job title into a clean, canonical remote-friendly format for job search and ATS optimization.",
  instructions: [
    "Enter a job title (any format)",
    "We normalize casing, remove duplicates, and ensure a clear remote-friendly title",
  ],
  async generate(input: string) {
    if (!input) return "Please enter a job title.";

    const raw = input.trim();
    if (!raw) return "Invalid job title.";

    let base = raw.toLowerCase();

    // Remove existing remote markers
    base = base
      .replace(/\(remote\)/gi, "")
      .replace(/\[remote\]/gi, "")
      .replace(/remote[- ]only/gi, "")
      .replace(/fully remote/gi, "")
      .replace(/remote first/gi, "")
      .replace(/\s+remote$/gi, "")
      .trim();

    // Simple normalization map
    const replacements: { pattern: RegExp; value: string }[] = [
      { pattern: /\bfrontend dev(eloper)?\b/gi, value: "Frontend Developer" },
      { pattern: /\bbackend dev(eloper)?\b/gi, value: "Backend Developer" },
      {
        pattern: /\bfull[- ]stack dev(eloper)?\b/gi,
        value: "Full-Stack Developer",
      },
      { pattern: /\bsoftware dev(eloper)?\b/gi, value: "Software Developer" },
      { pattern: /\bsde\b/gi, value: "Software Engineer" },
      { pattern: /\bfe dev\b/gi, value: "Frontend Developer" },
      { pattern: /\bbe dev\b/gi, value: "Backend Developer" },
    ];

    let normalized = base;
    for (const rule of replacements) {
      if (rule.pattern.test(normalized)) {
        normalized = normalized.replace(rule.pattern, rule.value);
      }
    }

    // Title case
    normalized = normalized
      .split(/\s+/)
      .filter(Boolean)
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");

    if (!normalized) {
      return "Invalid job title.";
    }

    // Ensure Remote marker
    const alreadyRemote = /remote/i.test(normalized);
    const finalTitle = alreadyRemote
      ? normalized
      : `${normalized} (Remote)`;

    return finalTitle;
  },
};
