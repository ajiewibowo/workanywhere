// lib/programmatic/data/roles.config.ts

/**
 * Batch 1 — Role List (20 roles)
 *
 * Ini adalah seed awal Phase 6 untuk:
 * - test Role Factory v1
 * - test semantic pipeline
 * - test sitemap v2
 * - test related roles v2
 *
 * Semua role menggunakan schema dari ProgrammaticRoleConfig.
 */

import {
  ProgrammaticRoleConfig,
  createRoleConfig
} from "@/lib/programmatic/role-factory/ProgrammaticRoleConfig";

export const ROLES: ProgrammaticRoleConfig[] = [
  // --------------------------
  // SOFTWARE ENGINEERING
  // --------------------------
  createRoleConfig({
    slug: "frontend-developer",
    title: "Frontend Developer",
    seoDescription:
      "Find remote Frontend Developer jobs worldwide. Work with React, TypeScript, Next.js, and modern frontend ecosystems.",
    category: "software-engineering",
    defaultFilters: {
      seniority: "mid",
      remoteLevel: "remote-only",
      keywords: ["react", "typescript", "next.js"],
    },
    flags: { priority: "high", featured: true },
  }),

  createRoleConfig({
    slug: "backend-developer",
    title: "Backend Developer",
    seoDescription:
      "Remote Backend Developer jobs using Node.js, Go, Python, and scalable backend systems. Global companies hiring now.",
    category: "software-engineering",
    defaultFilters: {
      seniority: "mid",
      remoteLevel: "remote-only",
      keywords: ["node", "api", "microservices"],
    },
    flags: { priority: "high" },
  }),

  // --- SANDBOX CORE ROLES (Phase 15B) ---
  createRoleConfig({
    slug: "software-engineer",
    title: "Software Engineer",
    seoDescription:
      "Remote Software Engineer jobs designing, building, and maintaining software systems across the stack, from backend services to user-facing applications.",
    category: "software-engineering",
    defaultFilters: {
      seniority: "mid",
      remoteLevel: "remote-only",
      keywords: ["software", "engineer", "code", "system-design"],
    },
    flags: { priority: "high", featured: true },
  }),

  createRoleConfig({
    slug: "full-stack-developer",
    title: "Full Stack Developer",
    seoDescription:
      "Discover remote Full Stack Developer opportunities working on both frontend and backend systems across global teams.",
    category: "software-engineering",
    defaultFilters: {
      keywords: ["react", "node", "typescript"],
    },
    flags: { priority: "high" },
  }),

  createRoleConfig({
    slug: "react-developer",
    title: "React Developer",
    seoDescription:
      "Remote React Developer jobs using React, Next.js, TypeScript, and modern UI frameworks. Worldwide hiring.",
    category: "software-engineering",
    defaultFilters: {
      keywords: ["react", "next.js", "typescript"],
    },
  }),

  createRoleConfig({
    slug: "nodejs-developer",
    title: "Node.js Developer",
    seoDescription:
      "Remote Node.js Developer jobs focused on APIs, backend services, and scalable distributed systems.",
    category: "software-engineering",
    defaultFilters: {
      keywords: ["node", "api", "express"],
    },
  }),

  createRoleConfig({
    slug: "cloud-engineer",
    title: "Cloud Engineer",
    seoDescription:
      "Remote Cloud Engineer jobs for AWS, GCP, Azure, and cloud-native infrastructure roles.",
    category: "infra",
    defaultFilters: {
      keywords: ["aws", "gcp", "terraform"],
    },
    flags: { priority: "medium" },
  }),

  createRoleConfig({
    slug: "devops-engineer",
    title: "DevOps Engineer",
    seoDescription:
      "Remote DevOps Engineer jobs involving CI/CD pipelines, automation, cloud infrastructure, and SRE tooling.",
    category: "infra",
  }),

  createRoleConfig({
    slug: "mobile-developer",
    title: "Mobile Developer",
    seoDescription:
      "Remote Mobile Developer jobs for iOS, Android, React Native, and cross-platform apps.",
    category: "software-engineering",
  }),

  createRoleConfig({
    slug: "ios-developer",
    title: "iOS Developer",
    seoDescription:
      "Remote iOS Developer jobs working with Swift, SwiftUI, and iOS native development for global companies.",
    category: "software-engineering",
  }),

  createRoleConfig({
    slug: "android-developer",
    title: "Android Developer",
    seoDescription:
      "Remote Android Developer jobs working with Kotlin, Jetpack Compose, and modern Android frameworks.",
    category: "software-engineering",
  }),

  // --------------------------
  // QA & TESTING
  // --------------------------
  createRoleConfig({
    slug: "qa-engineer",
    title: "QA Engineer",
    seoDescription:
      "Remote QA Engineer jobs focusing on manual testing, test planning, and product quality assurance.",
    category: "software-engineering",
  }),

  createRoleConfig({
    slug: "test-automation-engineer",
    title: "Test Automation Engineer",
    seoDescription:
      "Remote Test Automation roles working with Playwright, Cypress, Selenium, and automation frameworks.",
    category: "software-engineering",
    defaultFilters: {
      keywords: ["automation", "playwright", "cypress"],
    },
  }),

  // --------------------------
  // DATA & AI
  // --------------------------
  createRoleConfig({
    slug: "data-engineer",
    title: "Data Engineer",
    seoDescription:
      "Remote Data Engineer jobs working on pipelines, ETL, data lakes, and distributed data systems.",
    category: "data",
  }),

  createRoleConfig({
    slug: "machine-learning-engineer",
    title: "Machine Learning Engineer",
    seoDescription:
      "Remote Machine Learning Engineer jobs working with ML models, pipelines, and production AI systems.",
    category: "ai-ml",
  }),

  createRoleConfig({
    slug: "ai-engineer",
    title: "AI Engineer",
    seoDescription:
      "Remote AI Engineer opportunities focusing on LLMs, vector databases, embeddings, and modern AI systems.",
    category: "ai-ml",
    flags: { priority: "high", featured: true },
  }),

  // --------------------------
  // INFRA / SECURITY
  // --------------------------
  createRoleConfig({
    slug: "infrastructure-engineer",
    title: "Infrastructure Engineer",
    seoDescription:
      "Remote Infrastructure Engineer jobs focused on systems, automation, cloud foundations, and reliability.",
    category: "infra",
  }),

  createRoleConfig({
    slug: "security-engineer",
    title: "Security Engineer",
    seoDescription:
      "Remote Security Engineer jobs in application security, cloud security, and incident response.",
    category: "security",
  }),

  // --------------------------
  // PRODUCT / DESIGN
  // --------------------------
  createRoleConfig({
    slug: "product-manager",
    title: "Product Manager",
    seoDescription:
      "Remote Product Manager jobs leading product strategy, roadmaps, and cross-functional teams.",
    category: "product",
  }),

  createRoleConfig({
    slug: "ux-designer",
    title: "UX Designer",
    seoDescription:
      "Remote UX Designer jobs covering user research, information architecture, and experience design.",
    category: "design",
  }),

  createRoleConfig({
    slug: "ui-designer",
    title: "UI Designer",
    seoDescription:
      "Remote UI Designer roles focused on interface design, visual systems, and product aesthetics.",
    category: "design",
  }),
];

/**
 * Helper untuk export roles.
 * RoleFactory akan import dari sini.
 */
export function getAllRoles(): ProgrammaticRoleConfig[] {
  return ROLES;
}
