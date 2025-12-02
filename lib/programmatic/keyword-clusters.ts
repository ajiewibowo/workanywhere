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
  "react-developer": [
    "react developer",
    "react engineer",
    "frontend react",
    "react js",
    "reactjs",
  ],
  "frontend-developer": [
    "frontend developer",
    "frontend engineer",
    "ui developer",
    "web developer",
    "javascript developer",
  ],
  "react-native-developer": [
    "react native",
    "mobile react",
    "react native developer",
    "cross platform mobile",
  ],
  "backend-developer": [
    "backend developer",
    "backend engineer",
    "server side",
    "api developer",
  ],
  "fullstack-developer": [
    "fullstack developer",
    "full stack",
    "full-stack engineer",
    "fullstack engineer",
  ],
  "nodejs-developer": [
    "nodejs developer",
    "node.js",
    "node developer",
    "javascript backend",
  ],
  "python-developer": [
    "python developer",
    "python engineer",
    "django developer",
    "flask developer",
  ],
  "golang-developer": [
    "golang developer",
    "go developer",
    "go engineer",
    "golang engineer",
  ],
  "mobile-developer": [
    "mobile developer",
    "mobile engineer",
    "ios android",
    "app developer",
  ],
  "android-developer": [
    "android developer",
    "android engineer",
    "kotlin developer",
    "java android",
  ],
  "ios-developer": [
    "ios developer",
    "ios engineer",
    "swift developer",
    "iphone developer",
  ],
  "devops-engineer": [
    "devops engineer",
    "devops",
    "ci cd",
    "automation engineer",
  ],
  "cloud-engineer": [
    "cloud engineer",
    "aws engineer",
    "azure engineer",
    "cloud architect",
  ],
  "site-reliability-engineer": [
    "sre",
    "site reliability",
    "reliability engineer",
    "production engineer",
  ],
  "infrastructure-engineer": [
    "infrastructure engineer",
    "infrastructure",
    "systems engineer",
    "platform engineer",
  ],
  "data-engineer": [
    "data engineer",
    "data pipeline",
    "etl engineer",
    "big data engineer",
  ],
};
