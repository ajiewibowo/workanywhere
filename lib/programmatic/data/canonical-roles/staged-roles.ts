// lib/programmatic/data/canonical-roles/staged-roles.ts
//
// STAGED CANONICAL ROLES (260 roles)
// Default: enabled: false
// Enable manually by setting enabled: true
//
// Source: docs/260-additional-canonical-role-set.md

import type { CanonicalRole } from "./roles";
import type { RoleFamilyId } from "./families";

/**
 * Helper: Convert role label to slug
 * e.g. "Software Engineer" → "software-engineer"
 */
function labelToSlug(label: string): string {
  return label
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

/**
 * STAGED CANONICAL ROLES
 * 
 * All roles default to enabled: false
 * To enable: Set enabled: true for the role(s) you want to activate
 * 
 * Enable in batches (20-30 roles) for gradual rollout
 */
export const STAGED_CANONICAL_ROLES: CanonicalRole[] = [
  // ─────────────────────────────────────────────
  // 1️⃣ Core Tech Roles (Engineering, Data, Infra)
  // ─────────────────────────────────────────────

  // Software & Web
  {
    slug: "software-developer",
    label: "Software Developer",
    family: "software-engineering",
    group: "general-software",
    enabled: false,
  },
  {
    slug: "web-developer",
    label: "Web Developer",
    family: "software-engineering",
    group: "web-development",
    enabled: true,
  },
  {
    slug: "frontend-developer",
    label: "Frontend Developer",
    family: "software-engineering",
    group: "frontend-development",
    enabled: true,
  },
  {
    slug: "backend-developer",
    label: "Backend Developer",
    family: "software-engineering",
    group: "backend-development",
    enabled: true,
  },
  {
    slug: "full-stack-developer",
    label: "Full Stack Developer",
    family: "software-engineering",
    group: "fullstack-development",
    enabled: true,
  },
  {
    slug: "mobile-developer",
    label: "Mobile Developer",
    family: "software-engineering",
    group: "mobile-development",
    enabled: true,
  },
  {
    slug: "application-developer",
    label: "Application Developer",
    family: "software-engineering",
    group: "application-development",
    enabled: false,
  },

  // Backend / Systems
  {
    slug: "api-developer",
    label: "API Developer",
    family: "software-engineering",
    group: "backend-development",
    enabled: false,
  },
  {
    slug: "systems-engineer",
    label: "Systems Engineer",
    family: "software-engineering",
    group: "systems-engineering",
    enabled: false,
  },
  {
    slug: "embedded-software-engineer",
    label: "Embedded Software Engineer",
    family: "software-engineering",
    group: "embedded-systems",
    enabled: false,
  },
  {
    slug: "firmware-engineer",
    label: "Firmware Engineer",
    family: "software-engineering",
    group: "embedded-systems",
    enabled: false,
  },
  {
    slug: "build-engineer",
    label: "Build Engineer",
    family: "software-engineering",
    group: "devops",
    enabled: false,
  },
  {
    slug: "integration-engineer",
    label: "Integration Engineer",
    family: "software-engineering",
    group: "integration",
    enabled: false,
  },

  // DevOps / Infra / Cloud
  {
    slug: "devops-engineer",
    label: "DevOps Engineer",
    family: "infrastructure-it",
    group: "devops",
    enabled: true,
  },
  {
    slug: "cloud-engineer",
    label: "Cloud Engineer",
    family: "infrastructure-it",
    group: "infrastructure",
    enabled: true,
  },
  {
    slug: "infrastructure-engineer",
    label: "Infrastructure Engineer",
    family: "infrastructure-it",
    group: "infrastructure",
    enabled: false,
  },
  {
    slug: "platform-reliability-engineer",
    label: "Platform Reliability Engineer",
    family: "infrastructure-it",
    group: "platform-engineering",
    enabled: false,
  },
  {
    slug: "release-engineer",
    label: "Release Engineer",
    family: "infrastructure-it",
    group: "devops",
    enabled: false,
  },
  {
    slug: "observability-engineer",
    label: "Observability Engineer",
    family: "infrastructure-it",
    group: "observability",
    enabled: false,
  },
  {
    slug: "network-engineer",
    label: "Network Engineer",
    family: "infrastructure-it",
    group: "networking",
    enabled: false,
  },
  {
    slug: "network-administrator",
    label: "Network Administrator",
    family: "infrastructure-it",
    group: "networking",
    enabled: false,
  },
  {
    slug: "systems-administrator",
    label: "Systems Administrator",
    family: "infrastructure-it",
    group: "sysadmin",
    enabled: false,
  },

  // Security
  {
    slug: "application-security-engineer",
    label: "Application Security Engineer",
    family: "infrastructure-it",
    group: "security",
    enabled: false,
  },
  {
    slug: "cloud-security-engineer",
    label: "Cloud Security Engineer",
    family: "infrastructure-it",
    group: "security",
    enabled: false,
  },
  {
    slug: "information-security-engineer",
    label: "Information Security Engineer",
    family: "infrastructure-it",
    group: "security",
    enabled: false,
  },
  {
    slug: "cybersecurity-engineer",
    label: "Cybersecurity Engineer",
    family: "infrastructure-it",
    group: "security",
    enabled: false,
  },
  {
    slug: "security-analyst",
    label: "Security Analyst",
    family: "infrastructure-it",
    group: "security",
    enabled: false,
  },
  {
    slug: "soc-analyst",
    label: "SOC Analyst",
    family: "infrastructure-it",
    group: "security",
    enabled: false,
  },
  {
    slug: "penetration-tester",
    label: "Penetration Tester",
    family: "infrastructure-it",
    group: "security",
    enabled: false,
  },

  // Data
  {
    slug: "data-engineer",
    label: "Data Engineer",
    family: "data-analytics",
    group: "data-engineering",
    enabled: true,
  },
  {
    slug: "data-analyst",
    label: "Data Analyst",
    family: "data-analytics",
    group: "business-intelligence",
    enabled: true,
  },
  {
    slug: "data-scientist",
    label: "Data Scientist",
    family: "data-analytics",
    group: "data-engineering",
    enabled: true,
  },
  {
    slug: "analytics-engineer",
    label: "Analytics Engineer",
    family: "data-analytics",
    group: "data-engineering",
    enabled: true,
  },
  {
    slug: "business-intelligence-engineer",
    label: "Business Intelligence Engineer",
    family: "data-analytics",
    group: "business-intelligence",
    enabled: false,
  },
  {
    slug: "database-engineer",
    label: "Database Engineer",
    family: "data-analytics",
    group: "database",
    enabled: false,
  },
  {
    slug: "database-administrator",
    label: "Database Administrator",
    family: "data-analytics",
    group: "database",
    enabled: false,
  },
  {
    slug: "etl-developer",
    label: "ETL Developer",
    family: "data-analytics",
    group: "data-engineering",
    enabled: false,
  },

  // AI / ML
  {
    slug: "machine-learning-engineer",
    label: "Machine Learning Engineer",
    family: "machine-learning",
    group: "ml-engineering",
    enabled: true,
  },
  {
    slug: "applied-scientist",
    label: "Applied Scientist",
    family: "machine-learning",
    group: "ml-research",
    enabled: false,
  },
  {
    slug: "research-engineer",
    label: "Research Engineer",
    family: "machine-learning",
    group: "ml-research",
    enabled: false,
  },
  {
    slug: "nlp-engineer",
    label: "NLP Engineer",
    family: "machine-learning",
    group: "ml-engineering",
    enabled: false,
  },
  {
    slug: "computer-vision-engineer",
    label: "Computer Vision Engineer",
    family: "machine-learning",
    group: "ml-engineering",
    enabled: false,
  },

  // QA / Testing
  {
    slug: "qa-analyst",
    label: "QA Analyst",
    family: "software-engineering",
    group: "quality-assurance",
    enabled: false,
  },
  {
    slug: "test-engineer",
    label: "Test Engineer",
    family: "software-engineering",
    group: "quality-assurance",
    enabled: false,
  },
  {
    slug: "automation-engineer",
    label: "Automation Engineer",
    family: "software-engineering",
    group: "quality-assurance",
    enabled: false,
  },
  {
    slug: "software-tester",
    label: "Software Tester",
    family: "software-engineering",
    group: "quality-assurance",
    enabled: false,
  },

  // Game / Graphics
  {
    slug: "game-developer",
    label: "Game Developer",
    family: "software-engineering",
    group: "game-development",
    enabled: false,
  },
  {
    slug: "game-engineer",
    label: "Game Engineer",
    family: "software-engineering",
    group: "game-development",
    enabled: false,
  },
  {
    slug: "graphics-engineer",
    label: "Graphics Engineer",
    family: "software-engineering",
    group: "graphics",
    enabled: false,
  },

  // ─────────────────────────────────────────────
  // 2️⃣ Product, Design & UX Roles
  // ─────────────────────────────────────────────

  // Product
  {
    slug: "product-manager",
    label: "Product Manager",
    family: "product",
    group: "product-management",
    enabled: true,
  },
  {
    slug: "senior-product-manager",
    label: "Senior Product Manager",
    family: "product",
    group: "product-management",
    enabled: false,
  },
  {
    slug: "product-owner",
    label: "Product Owner",
    family: "product",
    group: "product-management",
    enabled: false,
  },
  {
    slug: "associate-product-manager",
    label: "Associate Product Manager",
    family: "product",
    group: "product-management",
    enabled: false,
  },
  {
    slug: "product-operations-manager",
    label: "Product Operations Manager",
    family: "product",
    group: "product-operations",
    enabled: false,
  },

  // Design
  {
    slug: "product-designer",
    label: "Product Designer",
    family: "design",
    group: "product-design",
    enabled: true,
  },
  {
    slug: "ui-designer",
    label: "UI Designer",
    family: "design",
    group: "ui-design",
    enabled: true,
  },
  {
    slug: "ux-designer",
    label: "UX Designer",
    family: "design",
    group: "ux-design",
    enabled: true,
  },
  {
    slug: "ux-ui-designer",
    label: "UX/UI Designer",
    family: "design",
    group: "product-design",
    enabled: false,
  },
  {
    slug: "interaction-designer",
    label: "Interaction Designer",
    family: "design",
    group: "ux-design",
    enabled: false,
  },
  {
    slug: "visual-designer",
    label: "Visual Designer",
    family: "design",
    group: "visual-design",
    enabled: false,
  },
  {
    slug: "digital-designer",
    label: "Digital Designer",
    family: "design",
    group: "digital-design",
    enabled: false,
  },

  // Research & Content UX
  {
    slug: "design-researcher",
    label: "Design Researcher",
    family: "design",
    group: "research",
    enabled: false,
  },
  {
    slug: "ux-writer",
    label: "UX Writer",
    family: "design",
    group: "content-design",
    enabled: false,
  },
  {
    slug: "content-designer",
    label: "Content Designer",
    family: "design",
    group: "content-design",
    enabled: false,
  },

  // Leadership
  {
    slug: "head-of-product",
    label: "Head of Product",
    family: "product",
    group: "product-leadership",
    enabled: false,
  },
  {
    slug: "design-manager",
    label: "Design Manager",
    family: "design",
    group: "design-leadership",
    enabled: false,
  },
  {
    slug: "ux-manager",
    label: "UX Manager",
    family: "design",
    group: "design-leadership",
    enabled: false,
  },

  // ─────────────────────────────────────────────
  // 3️⃣ Business, Ops & Support Roles
  // ─────────────────────────────────────────────

  // Operations
  {
    slug: "operations-analyst",
    label: "Operations Analyst",
    family: "business-operations",
    group: "operations",
    enabled: false,
  },
  {
    slug: "business-operations-manager",
    label: "Business Operations Manager",
    family: "business-operations",
    group: "operations",
    enabled: false,
  },
  {
    slug: "strategy-operations-manager",
    label: "Strategy & Operations Manager",
    family: "business-operations",
    group: "strategy-operations",
    enabled: false,
  },
  {
    slug: "delivery-manager",
    label: "Delivery Manager",
    family: "business-operations",
    group: "delivery",
    enabled: false,
  },

  // Business & Strategy
  {
    slug: "strategy-analyst",
    label: "Strategy Analyst",
    family: "business-operations",
    group: "strategy",
    enabled: false,
  },
  {
    slug: "management-consultant",
    label: "Management Consultant",
    family: "business-operations",
    group: "consulting",
    enabled: false,
  },
  {
    slug: "operations-consultant",
    label: "Operations Consultant",
    family: "business-operations",
    group: "consulting",
    enabled: false,
  },

  // Customer & Support
  {
    slug: "customer-success-manager",
    label: "Customer Success Manager",
    family: "customer-success",
    group: "success-management",
    enabled: true,
  },
  {
    slug: "customer-support-specialist",
    label: "Customer Support Specialist",
    family: "customer-success",
    group: "support",
    enabled: true,
  },
  {
    slug: "customer-support-representative",
    label: "Customer Support Representative",
    family: "customer-success",
    group: "support",
    enabled: false,
  },
  {
    slug: "customer-success-specialist",
    label: "Customer Success Specialist",
    family: "customer-success",
    group: "success-management",
    enabled: false,
  },
  {
    slug: "customer-experience-manager",
    label: "Customer Experience Manager",
    family: "customer-success",
    group: "cx",
    enabled: false,
  },
  {
    slug: "technical-support-specialist",
    label: "Technical Support Specialist",
    family: "customer-success",
    group: "support-technical",
    enabled: false,
  },

  // IT & Internal Ops
  {
    slug: "it-support-specialist",
    label: "IT Support Specialist",
    family: "infrastructure-it",
    group: "it-support",
    enabled: false,
  },
  {
    slug: "it-administrator",
    label: "IT Administrator",
    family: "infrastructure-it",
    group: "it-support",
    enabled: false,
  },
  {
    slug: "it-manager",
    label: "IT Manager",
    family: "infrastructure-it",
    group: "it-management",
    enabled: false,
  },

  // Finance & Legal
  {
    slug: "finance-manager",
    label: "Finance Manager",
    family: "business-operations",
    group: "finance",
    enabled: false,
  },
  {
    slug: "accounting-manager",
    label: "Accounting Manager",
    family: "business-operations",
    group: "finance",
    enabled: false,
  },
  {
    slug: "bookkeeper",
    label: "Bookkeeper",
    family: "business-operations",
    group: "finance",
    enabled: false,
  },
  {
    slug: "payroll-specialist",
    label: "Payroll Specialist",
    family: "business-operations",
    group: "finance",
    enabled: false,
  },
  {
    slug: "legal-operations-manager",
    label: "Legal Operations Manager",
    family: "business-operations",
    group: "legal",
    enabled: false,
  },
  {
    slug: "compliance-manager",
    label: "Compliance Manager",
    family: "business-operations",
    group: "legal",
    enabled: false,
  },

  // ─────────────────────────────────────────────
  // 4️⃣ Marketing, Growth & Sales Roles
  // ─────────────────────────────────────────────

  // Growth & Performance
  {
    slug: "digital-marketer",
    label: "Digital Marketer",
    family: "marketing",
    group: "growth",
    enabled: true,
  },
  {
    slug: "growth-manager",
    label: "Growth Manager",
    family: "marketing",
    group: "growth",
    enabled: false,
  },
  {
    slug: "paid-media-manager",
    label: "Paid Media Manager",
    family: "marketing",
    group: "paid-ads",
    enabled: false,
  },
  {
    slug: "demand-generation-manager",
    label: "Demand Generation Manager",
    family: "marketing",
    group: "demand-generation",
    enabled: false,
  },
  {
    slug: "lifecycle-marketing-manager",
    label: "Lifecycle Marketing Manager",
    family: "marketing",
    group: "lifecycle",
    enabled: false,
  },

  // Content & SEO
  {
    slug: "seo-specialist",
    label: "SEO Specialist",
    family: "marketing",
    group: "seo",
    enabled: true,
  },
  {
    slug: "seo-manager",
    label: "SEO Manager",
    family: "marketing",
    group: "seo",
    enabled: false,
  },
  {
    slug: "content-strategist",
    label: "Content Strategist",
    family: "marketing",
    group: "content",
    enabled: false,
  },
  {
    slug: "content-manager",
    label: "Content Manager",
    family: "marketing",
    group: "content",
    enabled: false,
  },
  {
    slug: "editorial-manager",
    label: "Editorial Manager",
    family: "marketing",
    group: "content",
    enabled: false,
  },
  {
    slug: "copywriter",
    label: "Copywriter",
    family: "marketing",
    group: "content",
    enabled: false,
  },
  {
    slug: "technical-copywriter",
    label: "Technical Copywriter",
    family: "marketing",
    group: "content",
    enabled: false,
  },

  // Brand & Comms
  {
    slug: "brand-manager",
    label: "Brand Manager",
    family: "marketing",
    group: "brand",
    enabled: false,
  },
  {
    slug: "marketing-manager",
    label: "Marketing Manager",
    family: "marketing",
    group: "general-marketing",
    enabled: false,
  },
  {
    slug: "product-marketing-manager",
    label: "Product Marketing Manager",
    family: "marketing",
    group: "product-marketing",
    enabled: false,
  },
  {
    slug: "communications-manager",
    label: "Communications Manager",
    family: "marketing",
    group: "communications",
    enabled: false,
  },
  {
    slug: "pr-manager",
    label: "PR Manager",
    family: "marketing",
    group: "communications",
    enabled: false,
  },

  // Sales
  {
    slug: "sales-representative",
    label: "Sales Representative",
    family: "sales",
    group: "general-sales",
    enabled: false,
  },
  {
    slug: "sales-executive",
    label: "Sales Executive",
    family: "sales",
    group: "closing",
    enabled: false,
  },
  {
    slug: "key-account-manager",
    label: "Key Account Manager",
    family: "sales",
    group: "account-management",
    enabled: false,
  },
  {
    slug: "sales-development-representative",
    label: "Sales Development Representative",
    family: "sales",
    group: "sdr",
    enabled: false,
  },
  {
    slug: "business-development-representative",
    label: "Business Development Representative",
    family: "sales",
    group: "bdr",
    enabled: false,
  },
  {
    slug: "revenue-manager",
    label: "Revenue Manager",
    family: "sales",
    group: "revenue",
    enabled: false,
  },

  // Partnerships
  {
    slug: "affiliate-manager",
    label: "Affiliate Manager",
    family: "sales",
    group: "partnerships",
    enabled: false,
  },

  // ─────────────────────────────────────────────
  // 5️⃣ Non-Tech but Remote-Friendly Roles
  // ─────────────────────────────────────────────

  // People / HR / Talent
  {
    slug: "recruiter",
    label: "Recruiter",
    family: "business-operations",
    group: "recruiting",
    enabled: false,
  },
  {
    slug: "talent-acquisition-specialist",
    label: "Talent Acquisition Specialist",
    family: "business-operations",
    group: "recruiting",
    enabled: false,
  },
  {
    slug: "talent-manager",
    label: "Talent Manager",
    family: "business-operations",
    group: "recruiting",
    enabled: false,
  },
  {
    slug: "hr-generalist",
    label: "HR Generalist",
    family: "business-operations",
    group: "hr",
    enabled: false,
  },
  {
    slug: "hr-manager",
    label: "HR Manager",
    family: "business-operations",
    group: "hr",
    enabled: false,
  },
  {
    slug: "people-operations-manager",
    label: "People Operations Manager",
    family: "business-operations",
    group: "hr",
    enabled: false,
  },
  {
    slug: "people-partner",
    label: "People Partner",
    family: "business-operations",
    group: "hr",
    enabled: false,
  },

  // Admin & Support
  {
    slug: "administrative-assistant",
    label: "Administrative Assistant",
    family: "business-operations",
    group: "assistant",
    enabled: false,
  },
  {
    slug: "operations-assistant",
    label: "Operations Assistant",
    family: "business-operations",
    group: "assistant",
    enabled: false,
  },

  // Writing & Editorial
  {
    slug: "technical-writer",
    label: "Technical Writer",
    family: "business-operations",
    group: "writing",
    enabled: false,
  },
  {
    slug: "documentation-specialist",
    label: "Documentation Specialist",
    family: "business-operations",
    group: "writing",
    enabled: false,
  },
  {
    slug: "editor",
    label: "Editor",
    family: "business-operations",
    group: "writing",
    enabled: false,
  },
  {
    slug: "content-editor",
    label: "Content Editor",
    family: "business-operations",
    group: "writing",
    enabled: false,
  },
  {
    slug: "proofreader",
    label: "Proofreader",
    family: "business-operations",
    group: "writing",
    enabled: false,
  },

  // Community & Social
  {
    slug: "community-manager",
    label: "Community Manager",
    family: "marketing",
    group: "community",
    enabled: false,
  },
  {
    slug: "community-lead",
    label: "Community Lead",
    family: "marketing",
    group: "community",
    enabled: false,
  },
  {
    slug: "social-media-strategist",
    label: "Social Media Strategist",
    family: "marketing",
    group: "social-media",
    enabled: false,
  },
  {
    slug: "social-media-specialist",
    label: "Social Media Specialist",
    family: "marketing",
    group: "social-media",
    enabled: false,
  },

  // Education & Training
  {
    slug: "instructional-designer",
    label: "Instructional Designer",
    family: "business-operations",
    group: "education",
    enabled: false,
  },
  {
    slug: "learning-development-manager",
    label: "Learning & Development Manager",
    family: "business-operations",
    group: "education",
    enabled: false,
  },
  {
    slug: "corporate-trainer",
    label: "Corporate Trainer",
    family: "business-operations",
    group: "education",
    enabled: false,
  },

  // Creative
  {
    slug: "creative-director",
    label: "Creative Director",
    family: "design",
    group: "creative",
    enabled: false,
  },
  {
    slug: "creative-producer",
    label: "Creative Producer",
    family: "design",
    group: "creative",
    enabled: false,
  },
  {
    slug: "video-editor",
    label: "Video Editor",
    family: "design",
    group: "creative",
    enabled: false,
  },
  {
    slug: "motion-designer",
    label: "Motion Designer",
    family: "design",
    group: "creative",
    enabled: false,
  },
  {
    slug: "multimedia-designer",
    label: "Multimedia Designer",
    family: "design",
    group: "creative",
    enabled: false,
  },
];

/**
 * Get all staged roles (enabled + disabled)
 */
export function getAllStagedRoles(): CanonicalRole[] {
  return STAGED_CANONICAL_ROLES;
}

/**
 * Get only enabled staged roles
 */
export function getEnabledStagedRoles(): CanonicalRole[] {
  return STAGED_CANONICAL_ROLES.filter((role) => role.enabled !== false);
}

/**
 * Check if a staged role is enabled
 */
export function isStagedRoleEnabled(slug: string): boolean {
  const role = STAGED_CANONICAL_ROLES.find((r) => r.slug === slug);
  return role?.enabled === true;
}

