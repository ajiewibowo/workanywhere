import type { ProgrammaticRoleSlug } from "./types";

/**
 * Keyword clusters for Featured Jobs V2
 *
 * Maps programmatic role slugs to arrays of keywords used for job matching.
 * Keywords are ordered by priority (earlier keywords have higher weight in scoring).
 *
 * NOTE:
 * - Tidak semua ProgrammaticRoleSlug wajib punya entry di sini.
 * - Untuk slug yang belum ada mapping, caller harus handle fallback (misal: [] atau default keywords).
 */
export const keywordClusters: Partial<Record<ProgrammaticRoleSlug, string[]>> = {
  "software-engineer": [
    "software engineer",
    "backend",
    "frontend",
    "fullstack",
    "developer",
    "engineer",
  ],
  "customer-support": [
    "customer support",
    "support",
    "help desk",
    "customer service",
  ],
  "customer-success-manager": [
    "customer success",
    "customer support",
    "account manager",
    "success manager",
  ],
  "product-manager": ["product manager", "product", "pm", "product owner"],
  "marketing-specialist": [
    "marketing",
    "growth",
    "performance marketing",
    "digital marketing",
  ],
  "social-media-manager": [
    "social media",
    "content",
    "marketing",
    "community",
  ],
  "sales-representative": [
    "sales",
    "account executive",
    "sdr",
    "business development",
  ],
  copywriter: ["copywriter", "content writer", "content", "writer"],
  "data-entry": ["data entry", "admin", "operations", "clerical"],
  "virtual-assistant": [
    "virtual assistant",
    "operations",
    "executive assistant",
    "admin",
  ],
};
