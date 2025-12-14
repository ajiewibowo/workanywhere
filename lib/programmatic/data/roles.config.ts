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
  createRoleConfig,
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
    slug: "data-scientist",
    title: "Data Scientist",
    seoDescription:
      "Remote Data Scientist jobs building predictive models, doing statistical analysis, and turning data into real business insights.",
    category: "data",
    defaultFilters: {
      keywords: ["python", "machine learning", "statistics"],
    },
  }),

  createRoleConfig({
    slug: "data-analyst",
    title: "Data Analyst",
    seoDescription:
      "Remote Data Analyst jobs interpreting data, building dashboards, generating insights, and supporting decision-making for product, business, and operations teams.",
    category: "data",
    defaultFilters: {
      seniority: "mid",
      remoteLevel: "remote-only",
      keywords: ["sql", "analytics", "dashboard", "reporting", "tableau"],
    },
    flags: { priority: "high" },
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

  // --------------------------
  // ENGINEERING (Canonical variants)
  // --------------------------
  createRoleConfig({
    slug: "frontend-engineer",
    title: "Frontend Engineer",
    seoDescription:
      "Find remote Frontend Engineer jobs worldwide. Build user interfaces with React, TypeScript, Next.js, and modern frontend technologies.",
    category: "software-engineering",
    defaultFilters: {
      seniority: "mid",
      remoteLevel: "remote-only",
      keywords: ["react", "typescript", "next.js"],
    },
    flags: { priority: "high", featured: true },
  }),

  createRoleConfig({
    slug: "backend-engineer",
    title: "Backend Engineer",
    seoDescription:
      "Remote Backend Engineer jobs building scalable APIs, microservices, and server-side systems using Node.js, Go, Python, and modern backend technologies.",
    category: "software-engineering",
    defaultFilters: {
      seniority: "mid",
      remoteLevel: "remote-only",
      keywords: ["node", "api", "microservices"],
    },
    flags: { priority: "high" },
  }),

  createRoleConfig({
    slug: "full-stack-engineer",
    title: "Full Stack Engineer",
    seoDescription:
      "Remote Full Stack Engineer opportunities working across frontend and backend systems, building end-to-end features for global teams.",
    category: "software-engineering",
    defaultFilters: {
      keywords: ["react", "node", "typescript"],
    },
    flags: { priority: "high" },
  }),

  createRoleConfig({
    slug: "site-reliability-engineer",
    title: "Site Reliability Engineer",
    seoDescription:
      "Remote Site Reliability Engineer jobs ensuring system reliability, performance, and scalability through monitoring, automation, and incident response.",
    category: "infra",
    defaultFilters: {
      keywords: ["sre", "reliability", "monitoring", "automation"],
    },
  }),

  createRoleConfig({
    slug: "analytics-engineer",
    title: "Analytics Engineer",
    seoDescription:
      "Remote Analytics Engineer jobs building data pipelines, transforming raw data into analytics-ready datasets, and maintaining data quality for business intelligence.",
    category: "data",
    defaultFilters: {
      keywords: ["analytics", "data-pipelines", "etl", "sql"],
    },
  }),

  // --------------------------
  // DATA & ANALYTICS (Additional)
  // --------------------------
  createRoleConfig({
    slug: "business-analyst",
    title: "Business Analyst",
    seoDescription:
      "Remote Business Analyst jobs analyzing business processes, requirements, and data to drive strategic decisions and improve operational efficiency.",
    category: "data",
    defaultFilters: {
      keywords: ["business-analysis", "requirements", "process-improvement"],
    },
  }),

  createRoleConfig({
    slug: "business-intelligence-analyst",
    title: "Business Intelligence Analyst",
    seoDescription:
      "Remote Business Intelligence Analyst jobs creating dashboards, reports, and data visualizations to help organizations make data-driven decisions.",
    category: "data",
    defaultFilters: {
      keywords: ["bi", "business-intelligence", "dashboards", "reporting"],
    },
  }),

  // --------------------------
  // PRODUCT & DESIGN (Additional)
  // --------------------------
  createRoleConfig({
    slug: "technical-product-manager",
    title: "Technical Product Manager",
    seoDescription:
      "Remote Technical Product Manager jobs bridging engineering and product, defining technical roadmaps and driving product strategy for technical products.",
    category: "product",
    defaultFilters: {
      keywords: ["technical", "product", "engineering", "roadmap"],
    },
  }),

  createRoleConfig({
    slug: "project-manager",
    title: "Project Manager",
    seoDescription:
      "Remote Project Manager jobs planning, executing, and delivering projects on time and within budget across cross-functional teams.",
    category: "product",
    defaultFilters: {
      keywords: ["project-management", "planning", "delivery"],
    },
  }),

  createRoleConfig({
    slug: "program-manager",
    title: "Program Manager",
    seoDescription:
      "Remote Program Manager jobs overseeing multiple related projects, coordinating resources, and ensuring strategic alignment across programs.",
    category: "product",
    defaultFilters: {
      keywords: ["program-management", "strategy", "coordination"],
    },
  }),

  createRoleConfig({
    slug: "ui-ux-designer",
    title: "UI/UX Designer",
    seoDescription:
      "Remote UI/UX Designer jobs combining user experience research and interface design to create intuitive, beautiful digital products.",
    category: "design",
    defaultFilters: {
      keywords: ["ui", "ux", "design", "user-experience"],
    },
  }),

  createRoleConfig({
    slug: "product-designer",
    title: "Product Designer",
    seoDescription:
      "Remote Product Designer jobs designing end-to-end product experiences, from user research to visual design and prototyping.",
    category: "design",
    defaultFilters: {
      keywords: ["product-design", "design", "prototyping"],
    },
  }),

  createRoleConfig({
    slug: "ux-researcher",
    title: "UX Researcher",
    seoDescription:
      "Remote UX Researcher jobs conducting user research, interviews, and usability testing to inform product design and strategy decisions.",
    category: "design",
    defaultFilters: {
      keywords: ["ux-research", "user-research", "usability", "interviews"],
    },
  }),

  // --------------------------
  // MARKETING & GROWTH
  // --------------------------
  createRoleConfig({
    slug: "digital-marketer",
    title: "Digital Marketer",
    seoDescription:
      "Remote Digital Marketer jobs executing digital marketing campaigns across channels including social media, email, content, and paid advertising.",
    category: "marketing",
    defaultFilters: {
      keywords: ["digital-marketing", "campaigns", "social-media"],
    },
  }),

  createRoleConfig({
    slug: "growth-marketer",
    title: "Growth Marketer",
    seoDescription:
      "Remote Growth Marketer jobs driving user acquisition, retention, and revenue growth through data-driven experiments and marketing strategies.",
    category: "growth",
    defaultFilters: {
      keywords: ["growth", "acquisition", "retention", "experiments"],
    },
  }),

  createRoleConfig({
    slug: "performance-marketer",
    title: "Performance Marketer",
    seoDescription:
      "Remote Performance Marketer jobs optimizing paid advertising campaigns, tracking ROI, and scaling profitable marketing channels.",
    category: "marketing",
    defaultFilters: {
      keywords: ["performance-marketing", "paid-ads", "roi", "optimization"],
    },
  }),

  createRoleConfig({
    slug: "seo-specialist",
    title: "SEO Specialist",
    seoDescription:
      "Remote SEO Specialist jobs optimizing websites for search engines, improving organic visibility, and driving qualified traffic through SEO strategies.",
    category: "marketing",
    defaultFilters: {
      keywords: ["seo", "search-engine-optimization", "organic-traffic"],
    },
  }),

  createRoleConfig({
    slug: "content-marketer",
    title: "Content Marketer",
    seoDescription:
      "Remote Content Marketer jobs creating and distributing valuable content to attract, engage, and convert target audiences.",
    category: "marketing",
    defaultFilters: {
      keywords: ["content-marketing", "content-creation", "blogging"],
    },
  }),

  createRoleConfig({
    slug: "social-media-manager",
    title: "Social Media Manager",
    seoDescription:
      "Remote Social Media Manager jobs managing brand presence across social platforms, creating content, and engaging with communities.",
    category: "marketing",
    defaultFilters: {
      keywords: ["social-media", "community-management", "content"],
    },
  }),

  createRoleConfig({
    slug: "email-marketer",
    title: "Email Marketer",
    seoDescription:
      "Remote Email Marketer jobs designing, executing, and optimizing email campaigns to nurture leads and drive conversions.",
    category: "marketing",
    defaultFilters: {
      keywords: ["email-marketing", "campaigns", "automation"],
    },
  }),

  // --------------------------
  // BUSINESS & SALES
  // --------------------------
  createRoleConfig({
    slug: "operations-manager",
    title: "Operations Manager",
    seoDescription:
      "Remote Operations Manager jobs optimizing business processes, managing day-to-day operations, and ensuring operational efficiency.",
    category: "operations",
    defaultFilters: {
      keywords: ["operations", "process-optimization", "efficiency"],
    },
  }),

  createRoleConfig({
    slug: "customer-success-manager",
    title: "Customer Success Manager",
    seoDescription:
      "Remote Customer Success Manager jobs ensuring customer satisfaction, driving product adoption, and reducing churn through proactive relationship management.",
    category: "customer-success",
    defaultFilters: {
      keywords: ["customer-success", "retention", "satisfaction"],
    },
  }),

  createRoleConfig({
    slug: "account-manager",
    title: "Account Manager",
    seoDescription:
      "Remote Account Manager jobs managing client relationships, ensuring satisfaction, and identifying opportunities for account growth.",
    category: "sales",
    defaultFilters: {
      keywords: ["account-management", "client-relations", "retention"],
    },
  }),

  createRoleConfig({
    slug: "sales-manager",
    title: "Sales Manager",
    seoDescription:
      "Remote Sales Manager jobs leading sales teams, setting targets, coaching reps, and driving revenue growth through strategic sales management.",
    category: "sales",
    defaultFilters: {
      keywords: ["sales-management", "team-leadership", "revenue"],
    },
  }),

  createRoleConfig({
    slug: "business-development-manager",
    title: "Business Development Manager",
    seoDescription:
      "Remote Business Development Manager jobs identifying new business opportunities, building partnerships, and expanding market reach.",
    category: "sales",
    defaultFilters: {
      keywords: ["business-development", "partnerships", "expansion"],
    },
  }),

  createRoleConfig({
    slug: "revenue-operations-manager",
    title: "Revenue Operations Manager",
    seoDescription:
      "Remote Revenue Operations Manager jobs optimizing revenue processes, managing sales tech stack, and enabling sales and marketing alignment.",
    category: "bizops",
    defaultFilters: {
      keywords: ["revenue-ops", "sales-ops", "revenue-operations"],
    },
  }),

  createRoleConfig({
    slug: "partnerships-manager",
    title: "Partnerships Manager",
    seoDescription:
      "Remote Partnerships Manager jobs building and managing strategic partnerships, alliances, and channel relationships to drive growth.",
    category: "sales",
    defaultFilters: {
      keywords: ["partnerships", "alliances", "channel"],
    },
  }),

  createRoleConfig({
    slug: "sales-operations-manager",
    title: "Sales Operations Manager",
    seoDescription:
      "Remote Sales Operations Manager jobs optimizing sales processes, managing CRM systems, and providing data-driven insights to sales teams.",
    category: "bizops",
    defaultFilters: {
      keywords: ["sales-ops", "crm", "sales-process"],
    },
  }),

  // --------------------------
  // SUPPORT & ADMIN
  // --------------------------
  createRoleConfig({
    slug: "customer-support-specialist",
    title: "Customer Support Specialist",
    seoDescription:
      "Remote Customer Support Specialist jobs helping customers resolve issues, answering questions, and ensuring positive customer experiences.",
    category: "support",
    defaultFilters: {
      keywords: ["customer-support", "help-desk", "customer-service"],
    },
  }),

  createRoleConfig({
    slug: "technical-support-engineer",
    title: "Technical Support Engineer",
    seoDescription:
      "Remote Technical Support Engineer jobs providing technical assistance, troubleshooting complex issues, and helping customers with product technical problems.",
    category: "support",
    defaultFilters: {
      keywords: ["technical-support", "troubleshooting", "technical-assistance"],
    },
  }),

  createRoleConfig({
    slug: "virtual-assistant",
    title: "Virtual Assistant",
    seoDescription:
      "Remote Virtual Assistant jobs providing administrative support, managing schedules, handling communications, and assisting with various business tasks.",
    category: "other",
    defaultFilters: {
      keywords: ["virtual-assistant", "administrative", "scheduling"],
    },
  }),

  createRoleConfig({
    slug: "executive-assistant",
    title: "Executive Assistant",
    seoDescription:
      "Remote Executive Assistant jobs providing high-level administrative support to executives, managing calendars, coordinating meetings, and handling confidential matters.",
    category: "other",
    defaultFilters: {
      keywords: ["executive-assistant", "executive-support", "administrative"],
    },
  }),

  // --------------------------
  // FINANCE & PEOPLE
  // --------------------------
  createRoleConfig({
    slug: "financial-analyst",
    title: "Financial Analyst",
    seoDescription:
      "Remote Financial Analyst jobs analyzing financial data, creating forecasts, and providing insights to support business decision-making.",
    category: "finance",
    defaultFilters: {
      keywords: ["financial-analysis", "forecasting", "financial-modeling"],
    },
  }),

  createRoleConfig({
    slug: "accountant",
    title: "Accountant",
    seoDescription:
      "Remote Accountant jobs managing financial records, preparing tax returns, ensuring compliance, and providing accounting services for businesses.",
    category: "finance",
    defaultFilters: {
      keywords: ["accounting", "bookkeeping", "tax", "compliance"],
    },
  }),

  createRoleConfig({
    slug: "technical-recruiter",
    title: "Technical Recruiter",
    seoDescription:
      "Remote Technical Recruiter jobs sourcing, screening, and hiring technical talent, building relationships with candidates, and supporting engineering teams.",
    category: "people-hr",
    defaultFilters: {
      keywords: ["recruiting", "talent-acquisition", "hiring", "technical-recruiting"],
    },
  }),
];

/**
 * Helper untuk export roles.
 * RoleFactory akan import dari sini.
 */
export function getAllRoles(): ProgrammaticRoleConfig[] {
  return ROLES;
}

// =========================================================
// CANONICAL ROLE ALLOWLIST (Phase 40 — Strict Routing Guard)
// =========================================================

export type CanonicalRole = {
  slug: string;
  title: string;
};

export const CANONICAL_ROLES: CanonicalRole[] = [
  { slug: "software-engineer", title: "Software Engineer" },
  { slug: "frontend-engineer", title: "Frontend Engineer" },
  { slug: "backend-engineer", title: "Backend Engineer" },
  { slug: "full-stack-engineer", title: "Full Stack Engineer" },
  { slug: "mobile-developer", title: "Mobile Developer" },
  { slug: "ios-developer", title: "iOS Developer" },
  { slug: "android-developer", title: "Android Developer" },
  { slug: "devops-engineer", title: "DevOps Engineer" },
  { slug: "site-reliability-engineer", title: "Site Reliability Engineer" },
  { slug: "cloud-engineer", title: "Cloud Engineer" },
  { slug: "data-engineer", title: "Data Engineer" },
  { slug: "machine-learning-engineer", title: "Machine Learning Engineer" },
  { slug: "ai-engineer", title: "AI Engineer" },
  { slug: "qa-engineer", title: "QA Engineer" },
  { slug: "test-automation-engineer", title: "Test Automation Engineer" },
  { slug: "security-engineer", title: "Security Engineer" },

  { slug: "data-analyst", title: "Data Analyst" },
  { slug: "business-analyst", title: "Business Analyst" },
  { slug: "data-scientist", title: "Data Scientist" },
  { slug: "analytics-engineer", title: "Analytics Engineer" },
  { slug: "business-intelligence-analyst", title: "Business Intelligence Analyst" },

  { slug: "product-manager", title: "Product Manager" },
  { slug: "technical-product-manager", title: "Technical Product Manager" },
  { slug: "project-manager", title: "Project Manager" },
  { slug: "program-manager", title: "Program Manager" },
  { slug: "ui-ux-designer", title: "UI/UX Designer" },
  { slug: "product-designer", title: "Product Designer" },
  { slug: "ux-researcher", title: "UX Researcher" },

  { slug: "digital-marketer", title: "Digital Marketer" },
  { slug: "growth-marketer", title: "Growth Marketer" },
  { slug: "performance-marketer", title: "Performance Marketer" },
  { slug: "seo-specialist", title: "SEO Specialist" },
  { slug: "content-marketer", title: "Content Marketer" },
  { slug: "social-media-manager", title: "Social Media Manager" },
  { slug: "email-marketer", title: "Email Marketer" },

  { slug: "operations-manager", title: "Operations Manager" },
  { slug: "customer-success-manager", title: "Customer Success Manager" },
  { slug: "account-manager", title: "Account Manager" },
  { slug: "sales-manager", title: "Sales Manager" },
  { slug: "business-development-manager", title: "Business Development Manager" },
  { slug: "revenue-operations-manager", title: "Revenue Operations Manager" },
  { slug: "partnerships-manager", title: "Partnerships Manager" },
  { slug: "sales-operations-manager", title: "Sales Operations Manager" },

  { slug: "customer-support-specialist", title: "Customer Support Specialist" },
  { slug: "technical-support-engineer", title: "Technical Support Engineer" },
  { slug: "virtual-assistant", title: "Virtual Assistant" },
  { slug: "executive-assistant", title: "Executive Assistant" },

  { slug: "financial-analyst", title: "Financial Analyst" },
  { slug: "accountant", title: "Accountant" },
  { slug: "technical-recruiter", title: "Technical Recruiter" },
];

/**
 * Legacy: Set of canonical role slugs (for backward compatibility)
 * NOTE: This only includes the 50 LOCKED roles from roles.config.ts
 * For enabled check including staged roles, use getEnabledCanonicalRoleSlugSet() from canonical-roles
 */
export const CANONICAL_ROLE_SLUG_SET = new Set(
  CANONICAL_ROLES.map(r => r.slug)
);

/**
 * Extended Role Config for Sandbox (Phase 15B)
 *
 * Contains additional fields for Role Intelligence Sandbox:
 * - salary_range
 * - tags
 * - skill_clusters
 * - related_roles
 * - market_insights
 */
export interface ExtendedRoleConfig {
  title: string;
  description: string;
  salary_range: {
    min: number;
    max: number;
    currency: "USD";
  };
  tags: string[];
  skill_clusters: string[];
  related_roles: string[];
  market_insights: {
    demand_level: "high" | "medium" | "low";
    hiring_countries: string[];
    trend: string;
    ai_impact: string;
  };
  quick_facts?: string[]; // NEW – used for Quick Facts fallback
}

export const rolesConfig: Record<string, ExtendedRoleConfig> = {
  "backend-developer": {
    title: "Backend Developer",
    description:
      "Builds, optimizes, and maintains server-side logic, APIs, and system infrastructure.",
    salary_range: { min: 70000, max: 140000, currency: "USD" },
    tags: ["backend", "api", "server", "infrastructure", "database"],
    skill_clusters: [
      "Node.js / Express / Fastify",
      "Databases (PostgreSQL, MySQL, Redis)",
      "Microservices",
      "Cloud Platforms (AWS, GCP, Azure)",
      "Authentication & Security",
    ],
    related_roles: [
      "software-engineer",
      "devops-engineer",
      "database-engineer",
      "cloud-engineer",
    ],
    market_insights: {
      demand_level: "high",
      hiring_countries: ["US", "UK", "Germany", "Singapore", "Australia"],
      trend:
        "High demand due to microservices adoption and cloud-native architecture.",
      ai_impact:
        "AI automates boilerplate, but backend architecture & system thinking remain premium skills.",
    },
    quick_facts: [
      "Backend developers are responsible for the core business logic and data flows behind every product feature.",
      "Strong SQL fundamentals and API design skills are often more important than knowing many frameworks.",
      "Companies value backend engineers who can think about performance, reliability, and security as part of daily work.",
    ],
  },

  "frontend-developer": {
    title: "Frontend Developer",
    description:
      "Builds UI/UX experiences using modern web frameworks and design systems.",
    salary_range: { min: 65000, max: 130000, currency: "USD" },
    tags: ["frontend", "react", "ui", "javascript", "css"],
    skill_clusters: [
      "React / Next.js",
      "Design Systems & Component Libraries",
      "State Management",
      "Performance Optimization",
      "Accessibility (a11y)",
    ],
    related_roles: [
      "software-engineer",
      "ui-engineer",
      "fullstack-developer",
      "product-designer",
    ],
    market_insights: {
      demand_level: "high",
      hiring_countries: [
        "US",
        "Canada",
        "Netherlands",
        "Japan",
        "Indonesia",
      ],
      trend:
        "Strong demand driven by SaaS growth and complexity of frontend ecosystems.",
      ai_impact:
        "AI accelerates UI generation, but system-level thinking & UX judgement still human-led.",
    },
    quick_facts: [
      "Frontend developers shape how users experience a product day-to-day.",
      "Modern frontend work goes beyond pixels: accessibility, performance, and maintainability all matter.",
      "A strong portfolio of real interfaces is often more convincing than a long CV.",
    ],
  },

  "software-engineer": {
    title: "Software Engineer",
    description:
      "Generalist engineer who builds end-to-end systems, from backend logic to frontend components.",
    salary_range: { min: 80000, max: 150000, currency: "USD" },
    tags: ["software", "fullstack", "systems", "architecture"],
    skill_clusters: [
      "System Design",
      "Fullstack Development",
      "API Development",
      "Cloud Infrastructure",
      "Testing & CI/CD",
    ],
    related_roles: [
      "backend-developer",
      "frontend-developer",
      "fullstack-developer",
      "solutions-architect",
    ],
    market_insights: {
      demand_level: "high",
      hiring_countries: [
        "US",
        "UK",
        "India",
        "Singapore",
        "Remote Global",
      ],
      trend:
        "Most companies hire generalist engineers to increase team flexibility & execution speed.",
      ai_impact:
        "AI enhances productivity but increases demand for engineers who understand complex systems.",
    },
    quick_facts: [
      "Software engineers are generalists who can move between product features, infrastructure, and tooling.",
      "Most remote software engineering roles expect strong communication and async collaboration skills.",
      "Career paths include senior engineer, staff engineer, and eventually engineering leadership.",
    ],
  },

  "product-manager": {
    title: "Product Manager",
    description:
      "Defines product vision, aligns cross-functional teams, and drives product execution from strategy to launch.",
    salary_range: { min: 85000, max: 160000, currency: "USD" },
    tags: ["product", "management", "strategy", "roadmap", "delivery"],
    skill_clusters: [
      "Product Strategy & OKRs",
      "User Research & Discovery",
      "Roadmapping & Prioritization",
      "Cross-functional Leadership",
      "Data Analysis & Experimentation",
    ],
    related_roles: [
      "project-manager",
      "product-owner",
      "business-analyst",
      "ux-designer",
    ],
    market_insights: {
      demand_level: "high",
      hiring_countries: [
        "US",
        "Canada",
        "UK",
        "Singapore",
        "Australia",
      ],
      trend:
        "Growing demand as more companies adopt product-led growth models.",
      ai_impact:
        "AI accelerates research and analysis, but strategic decision-making and communication stay PM-driven.",
    },
    quick_facts: [
      "Product managers are responsible for outcomes, not just shipping features.",
      "Remote PMs rely heavily on written communication to align engineering, design, and stakeholders.",
      "Many PMs come from engineering, design, or operations backgrounds and grow into the role.",
    ],
  },

  "data-scientist": {
    title: "Data Scientist",
    description:
      "Builds predictive models, performs statistical analysis, and transforms raw data into actionable insights.",
    salary_range: { min: 90000, max: 170000, currency: "USD" },
    tags: [
      "data",
      "machine-learning",
      "statistics",
      "python",
      "analytics",
    ],
    skill_clusters: [
      "Machine Learning Algorithms",
      "Statistical Modeling",
      "Data Visualization (Tableau, PowerBI)",
      "Python (Pandas, NumPy, Scikit-learn)",
      "Experimentation & A/B Testing",
    ],
    related_roles: [
      "data-analyst",
      "machine-learning-engineer",
      "data-engineer",
      "quantitative-analyst",
    ],
    market_insights: {
      demand_level: "high",
      hiring_countries: [
        "US",
        "Germany",
        "India",
        "Singapore",
        "Remote Global",
      ],
      trend:
        "Demand remains stable across AI-driven companies, fintech, and SaaS.",
      ai_impact:
        "AI automates feature engineering, but human judgement for modeling, evaluation, and ethics remains critical.",
    },
    quick_facts: [
      "Data scientists help teams move from opinions to evidence-based decisions.",
      "SQL, experimentation, and communication are often more critical than complex modeling.",
      "Portfolios with real analyses and clear narratives stand out in a crowded field.",
    ],
  },

  "data-analyst": {
    title: "Data Analyst",
    description:
      "Transforms raw data into clear, actionable insights for product, business, and operations teams through dashboards, reports, and ad-hoc analyses.",
    salary_range: {
      min: 55000,
      max: 110000,
      currency: "USD",
    },
    tags: [
      "data",
      "analytics",
      "sql",
      "dashboards",
      "reporting",
      "business-intelligence",
    ],
    skill_clusters: [
      "SQL & relational databases",
      "BI & dashboard tools (Tableau, Looker, Power BI)",
      "Data cleaning & transformation",
      "Experimentation & A/B testing fundamentals",
      "Stakeholder communication & data storytelling",
    ],
    related_roles: [
      "data-scientist",
      "data-engineer",
      "analytics-engineer",
      "business-analyst",
    ],
    market_insights: {
      demand_level: "medium",
      hiring_countries: [
        "US",
        "UK",
        "Germany",
        "Singapore",
        "Remote Global",
      ],
      trend:
        "Steady demand across SaaS, fintech, and e-commerce as teams invest in self-serve analytics and instrumentation.",
      ai_impact:
        "AI accelerates query generation and charting, but analysts who understand the business context, design good metrics, and communicate trade-offs remain highly valuable.",
    },
    quick_facts: [
      "Data Analysts sit closest to the business questions, turning scattered metrics into clear recommendations.",
      "Strong SQL and a solid grasp of the product funnel often matter more than knowing many BI tools.",
      "Remote teams rely heavily on analysts who can document their work and make insights reusable for others.",
    ],
  },

  // ⬇️ paste new roles here

  "full-stack-developer": {
    title: "Full Stack Developer",
    description:
      "Builds end-to-end features across frontend and backend, owning the full delivery of product functionality.",
    salary_range: { min: 75000, max: 145000, currency: "USD" },
    tags: ["full stack", "typescript", "react", "node", "product"],
    skill_clusters: [
      "React / Next.js for web frontends",
      "Node.js / TypeScript backend APIs",
      "Database design & ORMs",
      "Authentication & authorization flows",
      "CI/CD and basic DevOps practices",
    ],
    related_roles: [
      "software-engineer",
      "backend-developer",
      "frontend-developer",
      "product-engineer",
    ],
    market_insights: {
      demand_level: "high",
      hiring_countries: ["US", "Canada", "UK", "Germany", "Remote Global"],
      trend:
        "Full stack roles remain popular in lean product teams that expect engineers to ship features end-to-end.",
      ai_impact:
        "AI accelerates boilerplate implementation, but product sense and integration judgement still require strong human ownership.",
    },
    quick_facts: [
      "Full stack developers can independently ship features from database to UI.",
      "This role fits best in lean teams where engineers own problems end-to-end.",
      "Strong TypeScript, React, and Node.js experience is a common combination in remote teams.",
    ],
  },

  "react-developer": {
    title: "React Developer",
    description:
      "Specializes in building rich interactive UIs using React and its ecosystem for modern web applications.",
    salary_range: { min: 65000, max: 125000, currency: "USD" },
    tags: ["react", "frontend", "javascript", "typescript", "spa"],
    skill_clusters: [
      "React core (hooks, context, components)",
      "Next.js / SPA routing and data fetching",
      "State management (React Query, Zustand, Redux)",
      "Styling (CSS-in-JS, Tailwind, design systems)",
      "Performance and accessibility tuning",
    ],
    related_roles: [
      "frontend-developer",
      "full-stack-developer",
      "ui-designer",
      "product-designer",
    ],
    market_insights: {
      demand_level: "high",
      hiring_countries: ["US", "UK", "Netherlands", "India", "Remote Global"],
      trend:
        "React remains the default frontend stack for many startups and scale-ups, especially in SaaS.",
      ai_impact:
        "AI can scaffold components and pages, but human designers and engineers still define UX flows and system boundaries.",
    },
    quick_facts: [
      "React remains the dominant frontend stack for modern web applications.",
      "Companies value React developers who understand state management and performance, not just components.",
      "Experience with Next.js, design systems, and async data fetching is a strong signal for remote roles.",
    ],
  },

  "nodejs-developer": {
    title: "Node.js Developer",
    description:
      "Focuses on building backend services, APIs, and tooling using Node.js and the JavaScript/TypeScript ecosystem.",
    salary_range: { min: 70000, max: 135000, currency: "USD" },
    tags: ["node.js", "backend", "api", "typescript", "microservices"],
    skill_clusters: [
      "Node.js runtime and event loop fundamentals",
      "REST/GraphQL API design",
      "Databases and ORMs (PostgreSQL, MongoDB, Prisma)",
      "Background jobs and queues",
      "Basic security, logging, and observability",
    ],
    related_roles: [
      "backend-developer",
      "software-engineer",
      "full-stack-developer",
      "cloud-engineer",
    ],
    market_insights: {
      demand_level: "high",
      hiring_countries: ["US", "Germany", "Poland", "Brazil", "Remote Global"],
      trend:
        "Node.js is widely used for APIs, BFFs, and internal tooling in product-led companies.",
      ai_impact:
        "AI helps generate boilerplate endpoints, but architecture, security, and performance tuning remain human-critical decisions.",
    },
    quick_facts: [
      "Node.js is widely used for APIs, BFFs, and internal tooling in product-led companies.",
      "Understanding the event loop, async patterns, and error handling is essential for production-grade Node.js.",
      "Node.js developers often collaborate closely with frontend teams on end-to-end features.",
    ],
  },

  "cloud-engineer": {
    title: "Cloud Engineer",
    description:
      "Designs, implements, and maintains cloud infrastructure to support scalable and secure applications.",
    salary_range: { min: 95000, max: 190000, currency: "USD" },
    tags: ["cloud", "aws", "gcp", "azure", "infrastructure"],
    skill_clusters: [
      "AWS / GCP / Azure core services",
      "Networking, VPCs, and load balancers",
      "Infrastructure as Code (Terraform, Pulumi, CloudFormation)",
      "Security best practices and IAM",
      "Cost optimization and monitoring",
    ],
    related_roles: [
      "devops-engineer",
      "site-reliability-engineer",
      "infrastructure-engineer",
      "security-engineer",
    ],
    market_insights: {
      demand_level: "high",
      hiring_countries: ["US", "UK", "Germany", "India", "Remote Global"],
      trend:
        "Cloud adoption continues to grow, with strong demand for engineers who can balance reliability, security, and cost.",
      ai_impact:
        "AI can suggest infra templates, but misconfigurations and security gaps still require experienced human review.",
    },
    quick_facts: [
      "Cloud engineers enable teams to scale products safely and cost-effectively.",
      "Solid knowledge of IAM, networking, and observability matters more than knowing every service by name.",
      "Engineers who can explain trade-offs between cost, reliability, and performance are highly valued.",
    ],
  },

  "devops-engineer": {
    title: "DevOps Engineer",
    description:
      "Builds and maintains the CI/CD pipelines, tooling, and infrastructure that enable teams to ship reliably.",
    salary_range: { min: 90000, max: 150000, currency: "USD" },
    tags: ["devops", "ci/cd", "kubernetes", "automation", "sre"],
    skill_clusters: [
      "CI/CD pipelines and automation",
      "Containerization (Docker, Kubernetes basics)",
      "Monitoring, logging, and alerting",
      "Infrastructure as Code",
      "Release management and incident response",
    ],
    related_roles: [
      "cloud-engineer",
      "site-reliability-engineer",
      "platform-engineer",
      "backend-developer",
    ],
    market_insights: {
      demand_level: "high",
      hiring_countries: ["US", "Canada", "Ireland", "India", "Remote Global"],
      trend:
        "DevOps roles remain essential as teams adopt microservices and complex cloud-native stacks.",
      ai_impact:
        "AI can help generate config and scripts, but operational excellence and on-call judgement are still human-driven.",
    },
    quick_facts: [
      "DevOps engineers focus on the systems and pipelines that keep deployments safe and repeatable.",
      "A good DevOps setup reduces friction for developers and improves overall team velocity.",
      "On-call responsibilities and incident response are often part of senior DevOps roles.",
    ],
  },

  "mobile-developer": {
    title: "Mobile Developer",
    description:
      "Builds mobile applications for iOS and Android using native or cross-platform frameworks.",
    salary_range: { min: 70000, max: 135000, currency: "USD" },
    tags: ["mobile", "ios", "android", "react-native", "flutter"],
    skill_clusters: [
      "Mobile platforms (iOS/Android) fundamentals",
      "Cross-platform frameworks (React Native, Flutter)",
      "App performance and offline handling",
      "API integration and auth flows",
      "App Store / Play Store release process",
    ],
    related_roles: [
      "ios-developer",
      "android-developer",
      "frontend-developer",
      "ui-designer",
    ],
    market_insights: {
      demand_level: "medium",
      hiring_countries: ["US", "UK", "Spain", "India", "Remote Global"],
      trend:
        "Demand is steady, with cross-platform skills increasingly favored for smaller teams.",
      ai_impact:
        "AI can assist with UI code and boilerplate, but platform nuances and UX polish still require human ownership.",
    },
    quick_facts: [
      "Mobile developers work closer to hardware constraints, offline use, and app store guidelines.",
      "Cross-platform experience (React Native or Flutter) can be a strong advantage for remote teams.",
      "A small set of polished apps is often more impressive than a long list of unfinished side projects.",
    ],
  },

  "ios-developer": {
    title: "iOS Developer",
    description:
      "Specializes in building iOS applications using Swift and the Apple ecosystem.",
    salary_range: { min: 75000, max: 140000, currency: "USD" },
    tags: ["ios", "swift", "mobile", "xcode", "apple"],
    skill_clusters: [
      "Swift and iOS SDK fundamentals",
      "UIKit / SwiftUI UI development",
      "Networking and offline storage",
      "App lifecycle and background modes",
      "App Store guidelines and distribution",
    ],
    related_roles: [
      "mobile-developer",
      "android-developer",
      "ui-designer",
      "product-designer",
    ],
    market_insights: {
      demand_level: "medium",
      hiring_countries: ["US", "UK", "Germany", "Remote Global"],
      trend:
        "iOS roles stay relevant for consumer and B2B apps, with preference for cross-functional collaboration skills.",
      ai_impact:
        "AI can generate sample code and UIs, but debugging, edge cases, and performance tuning remain human-led.",
    },
    quick_facts: [
      "iOS developers work within the Apple ecosystem, where UX quality expectations are high.",
      "Swift and SwiftUI are increasingly preferred over Objective-C for new projects.",
      "App Store review rules and platform conventions are an important part of the job.",
    ],
  },

  "android-developer": {
    title: "Android Developer",
    description:
      "Develops Android applications using Kotlin or Java, focusing on performance and compatibility.",
    salary_range: { min: 70000, max: 135000, currency: "USD" },
    tags: ["android", "kotlin", "java", "mobile", "play-store"],
    skill_clusters: [
      "Kotlin / Java and Android SDK",
      "UI components and layouts",
      "Lifecycle, services, and background work",
      "Offline storage and networking",
      "Release process and device compatibility",
    ],
    related_roles: [
      "mobile-developer",
      "ios-developer",
      "ui-designer",
      "product-designer",
    ],
    market_insights: {
      demand_level: "medium",
      hiring_countries: ["US", "India", "Eastern Europe", "Remote Global"],
      trend:
        "Android roles are common in global markets and emerging economies with mobile-first users.",
      ai_impact:
        "AI accelerates common patterns, but testing across devices and UX choices still rely on human judgment.",
    },
    quick_facts: [
      "Android developers need to handle a wide variety of devices, OS versions, and hardware profiles.",
      "Kotlin is now the preferred language for most modern Android projects.",
      "Good testing and release practices are essential due to fragmentation in the Android ecosystem.",
    ],
  },

  "qa-engineer": {
    title: "QA Engineer",
    description:
      "Ensures product quality by designing test plans, executing tests, and collaborating on bug resolution.",
    salary_range: { min: 55000, max: 100000, currency: "USD" },
    tags: ["qa", "testing", "quality", "manual-testing"],
    skill_clusters: [
      "Test plan and test case design",
      "Manual regression and exploratory testing",
      "Bug reporting and communication",
      "Basic API and UI testing tools",
      "Collaboration with engineering and product",
    ],
    related_roles: [
      "test-automation-engineer",
      "software-engineer-in-test",
      "support-engineer",
      "product-manager",
    ],
    market_insights: {
      demand_level: "medium",
      hiring_countries: ["US", "Eastern Europe", "India", "Remote Global"],
      trend:
        "Manual QA roles remain relevant, especially in complex products where nuanced user flows matter.",
      ai_impact:
        "AI can generate test ideas and scripts, but human testers still excel at exploratory testing and edge-case discovery.",
    },
    quick_facts: [
      "QA engineers catch issues before they impact real users and customer trust.",
      "Strong communication around bugs and reproduction steps is just as important as finding them.",
      "Many QA engineers grow into automation, SDET, or product quality leadership roles.",
    ],
  },

  "test-automation-engineer": {
    title: "Test Automation Engineer",
    description:
      "Builds and maintains automated test suites to ensure product quality at scale.",
    salary_range: { min: 65000, max: 115000, currency: "USD" },
    tags: ["test automation", "playwright", "cypress", "selenium", "qa"],
    skill_clusters: [
      "UI automation with Playwright/Cypress",
      "API and integration testing",
      "Test design and maintainability",
      "CI/CD integration for automated suites",
      "Metrics and flaky test management",
    ],
    related_roles: [
      "qa-engineer",
      "software-engineer-in-test",
      "frontend-developer",
      "devops-engineer",
    ],
    market_insights: {
      demand_level: "medium",
      hiring_countries: ["US", "UK", "India", "Remote Global"],
      trend:
        "Automation-focused QA roles are in demand as teams increase release frequency.",
      ai_impact:
        "AI can scaffold test cases and scripts, but designing resilient suites and guarding against flakiness is still a human skill.",
    },
    quick_facts: [
      "Test automation engineers help teams ship faster without sacrificing confidence.",
      "Reliable tests matter more than having a huge, flaky suite that nobody trusts.",
      "Experience integrating tests into CI/CD pipelines is highly valued in remote teams.",
    ],
  },

  "data-engineer": {
    title: "Data Engineer",
    description:
      "Builds and maintains data pipelines, warehouses, and tooling that power analytics and ML workloads.",
    salary_range: { min: 90000, max: 155000, currency: "USD" },
    tags: ["data", "pipelines", "etl", "warehousing", "analytics"],
    skill_clusters: [
      "Batch and streaming data pipelines",
      "Modern data stack (warehouses, lakes)",
      "ETL/ELT design and orchestration",
      "Data modeling and governance",
      "Python/SQL for data processing",
    ],
    related_roles: [
      "data-scientist",
      "analytics-engineer",
      "machine-learning-engineer",
      "software-engineer",
    ],
    market_insights: {
      demand_level: "high",
      hiring_countries: ["US", "UK", "Germany", "India", "Remote Global"],
      trend:
        "As companies centralize analytics, robust data engineering becomes a core capability.",
      ai_impact:
        "AI helps with transformations and query generation, but data quality, lineage, and architecture design remain human-led.",
    },
    quick_facts: [
      "Data engineers provide the clean, reliable data that analytics and ML teams depend on.",
      "Understanding data modeling and pipeline design is often more important than specific tools.",
      "Modern data engineers frequently work with warehouses, lakes, and orchestration tools in one stack.",
    ],
  },

  "machine-learning-engineer": {
    title: "Machine Learning Engineer",
    description:
      "Deploys and maintains machine learning models in production, bridging data science and software engineering.",
    salary_range: { min: 100000, max: 175000, currency: "USD" },
    tags: ["ml", "ai", "models", "mlops", "python"],
    skill_clusters: [
      "Model training and evaluation",
      "Feature engineering and pipelines",
      "Model deployment and serving",
      "Monitoring performance and drift",
      "Collaboration with data science and product teams",
    ],
    related_roles: [
      "data-scientist",
      "mlops-engineer",
      "software-engineer",
      "ai-engineer",
    ],
    market_insights: {
      demand_level: "high",
      hiring_countries: ["US", "Canada", "Israel", "India", "Remote Global"],
      trend:
        "ML roles shift from research-heavy to production-focused as companies operationalize AI.",
      ai_impact:
        "Paradoxically, AI increases demand for engineers who can deploy, govern, and monitor models safely.",
    },
    quick_facts: [
      "Machine Learning engineers turn experiments into reliable production systems.",
      "Monitoring model performance, drift, and data quality is a core part of the role.",
      "The strongest ML engineers combine modeling skills with solid software engineering fundamentals.",
    ],
  },

  "ai-engineer": {
    title: "AI Engineer",
    description:
      "Builds AI-powered features using LLMs and other AI services, often combining prompt engineering with strong software skills.",
    salary_range: { min: 105000, max: 180000, currency: "USD" },
    tags: ["ai", "llm", "prompt-engineering", "genai", "product"],
    skill_clusters: [
      "Prompt design and evaluation",
      "LLM integration via APIs and SDKs",
      "Retrieval, embeddings, and context design",
      "Safety, guardrails, and evaluation",
      "Product thinking for AI-powered experiences",
    ],
    related_roles: [
      "machine-learning-engineer",
      "software-engineer",
      "product-engineer",
      "data-scientist",
    ],
    market_insights: {
      demand_level: "high",
      hiring_countries: ["US", "UK", "EU hubs", "Remote Global"],
      trend:
        "AI engineer titles are rapidly emerging as companies add LLM-powered features to existing products.",
      ai_impact:
        "AI is the core of this role; engineers who can ship reliable features on top of volatile models are especially valuable.",
    },
    quick_facts: [
      "AI engineers focus on shipping LLM-powered features that are reliable in real-world usage.",
      "Prompt design, evaluation, and safe failure modes are crucial in this role.",
      "Engineers who can translate fuzzy ideas into concrete AI-powered workflows are in especially high demand.",
    ],
  },

  "infrastructure-engineer": {
    title: "Infrastructure Engineer",
    description:
      "Designs and maintains the low-level infrastructure that powers applications, from networks to compute and storage.",
    salary_range: { min: 95000, max: 165000, currency: "USD" },
    tags: ["infrastructure", "linux", "networking", "cloud", "scaling"],
    skill_clusters: [
      "Operating systems and Linux fundamentals",
      "Networking, load balancing, and routing",
      "Compute and storage architectures",
      "Observability and capacity planning",
      "Automation and configuration management",
    ],
    related_roles: [
      "cloud-engineer",
      "site-reliability-engineer",
      "devops-engineer",
      "security-engineer",
    ],
    market_insights: {
      demand_level: "medium",
      hiring_countries: ["US", "Germany", "France", "Remote Global"],
      trend:
        "Infra roles are evolving into platform and SRE roles as abstractions improve.",
      ai_impact:
        "AI assists with configs and troubleshooting, but deep systems knowledge is still rare and highly valued.",
    },
    quick_facts: [
      "Infrastructure engineers work on the lower layers that everything else depends on.",
      "Strong Linux, networking, and observability skills are key for this role.",
      "Infra engineers often collaborate with security, platform, and SRE teams on critical projects.",
    ],
  },

  "security-engineer": {
    title: "Security Engineer",
    description:
      "Protects applications and infrastructure by designing, reviewing, and monitoring security controls.",
    salary_range: { min: 95000, max: 170000, currency: "USD" },
    tags: ["security", "appsec", "infrastructure", "threat-modeling"],
    skill_clusters: [
      "Application security and secure coding practices",
      "Infrastructure and network security",
      "Threat modeling and risk assessment",
      "Security tooling and scanning",
      "Incident response and forensics basics",
    ],
    related_roles: [
      "infrastructure-engineer",
      "cloud-engineer",
      "devops-engineer",
      "compliance-analyst",
    ],
    market_insights: {
      demand_level: "high",
      hiring_countries: ["US", "UK", "EU", "Remote Global"],
      trend:
        "Security roles remain resilient regardless of macro cycles, especially in regulated industries.",
      ai_impact:
        "AI introduces new attack surfaces; security engineers who understand AI systems become even more critical.",
    },
    quick_facts: [
      "Security engineers help teams ship features without creating critical vulnerabilities.",
      "The role often mixes code review, tooling, education, and incident response.",
      "Engineers who understand both application code and infrastructure are especially valuable in security.",
    ],
  },

  "ux-designer": {
    title: "UX Designer",
    description:
      "Focuses on understanding users and designing flows, structures, and interactions that solve real problems.",
    salary_range: { min: 65000, max: 115000, currency: "USD" },
    tags: ["ux", "research", "design", "flows", "usability"],
    skill_clusters: [
      "User research and interviews",
      "Journey mapping and personas",
      "Information architecture and navigation",
      "Wireframing and prototyping",
      "Usability testing and iteration",
    ],
    related_roles: [
      "ui-designer",
      "product-designer",
      "product-manager",
      "ux-writer",
    ],
    market_insights: {
      demand_level: "medium",
      hiring_countries: ["US", "UK", "EU", "Remote Global"],
      trend:
        "UX roles stay important as products compete on user experience rather than features alone.",
      ai_impact:
        "AI can help generate alternatives, but understanding user context and making trade-offs is still a human craft.",
    },
    quick_facts: [
      "UX designers focus on understanding user needs and shaping flows that actually solve problems.",
      "Remote UX work relies heavily on async research, documentation, and workshop facilitation.",
      "Case studies that show process and reasoning carry more weight than polished screens alone.",
    ],
  },

  "ui-designer": {
    title: "UI Designer",
    description:
      "Designs the visual layer of digital products, including layout, typography, colors, and components.",
    salary_range: { min: 60000, max: 105000, currency: "USD" },
    tags: ["ui", "visual", "design-systems", "components", "figma"],
    skill_clusters: [
      "Visual design and composition",
      "Design systems and components",
      "Responsive layout and grids",
      "Micro-interactions and states",
      "Collaboration with engineers and PMs",
    ],
    related_roles: [
      "ux-designer",
      "product-designer",
      "frontend-developer",
      "brand-designer",
    ],
    market_insights: {
      demand_level: "medium",
      hiring_countries: ["US", "UK", "Europe", "Remote Global"],
      trend:
        "UI-specific roles are often blended with product design, but strong visual designers remain in demand.",
      ai_impact:
        "AI can propose visual variations, but maintaining coherent systems and brand alignment still depends on designers.",
    },
    quick_facts: [
      "UI designers are responsible for the visual language and interface clarity of a product.",
      "Consistency and good design systems often matter more than flashy visuals.",
      "Collaboration with engineers is key to ensuring designs translate well into the final product.",
    ],
  },
};
