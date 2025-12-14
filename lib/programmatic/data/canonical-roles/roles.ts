// lib/programmatic/data/canonical-roles/roles.ts

import type { RoleFamilyId } from "./families";

export type CanonicalRole = {
  slug: string; // e.g. "software-engineer"
  label: string; // e.g. "Software Engineer"
  family: RoleFamilyId;
  group: string; // lightweight cluster within family, e.g. "backend-development"
  enabled?: boolean; // Default: true for existing roles, false for staged roles
};

export const CANONICAL_ROLES: CanonicalRole[] = [
  // ─────────────────────────────────────────────
  // Software Engineering
  // ─────────────────────────────────────────────
  {
    slug: "software-engineer",
    label: "Software Engineer",
    family: "software-engineering",
    group: "general-software",
  },
  {
    slug: "backend-engineer",
    label: "Backend Engineer",
    family: "software-engineering",
    group: "backend-development",
  },
  {
    slug: "frontend-engineer",
    label: "Frontend Engineer",
    family: "software-engineering",
    group: "frontend-development",
  },
  {
    slug: "fullstack-engineer",
    label: "Fullstack Engineer",
    family: "software-engineering",
    group: "fullstack-development",
  },
  {
    slug: "mobile-engineer",
    label: "Mobile Engineer",
    family: "software-engineering",
    group: "mobile-development",
  },
  {
    slug: "ios-engineer",
    label: "iOS Engineer",
    family: "software-engineering",
    group: "mobile-development",
  },
  {
    slug: "android-engineer",
    label: "Android Engineer",
    family: "software-engineering",
    group: "mobile-development",
  },
  {
    slug: "cloud-engineer",
    label: "Cloud Engineer",
    family: "software-engineering",
    group: "cloud-engineering",
  },
  {
    slug: "platform-engineer",
    label: "Platform Engineer",
    family: "software-engineering",
    group: "platform-engineering",
  },
  {
    slug: "devops-engineer",
    label: "DevOps Engineer",
    family: "software-engineering",
    group: "devops",
  },
  {
    slug: "sre-engineer",
    label: "Site Reliability Engineer",
    family: "software-engineering",
    group: "devops",
  },
  {
    slug: "qa-engineer",
    label: "QA Engineer",
    family: "software-engineering",
    group: "quality-assurance",
  },
  {
    slug: "qa-automation-engineer",
    label: "QA Automation Engineer",
    family: "software-engineering",
    group: "quality-assurance",
  },
  {
    slug: "test-engineer",
    label: "Test Engineer",
    family: "software-engineering",
    group: "quality-assurance",
  },
  {
    slug: "security-engineer",
    label: "Security Engineer",
    family: "software-engineering",
    group: "security",
  },
  {
    slug: "infrastructure-engineer",
    label: "Infrastructure Engineer",
    family: "software-engineering",
    group: "infrastructure",
  },
  {
    slug: "engineering-manager",
    label: "Engineering Manager",
    family: "software-engineering",
    group: "engineering-management",
  },

  // ─────────────────────────────────────────────
  // Data & Analytics
  // ─────────────────────────────────────────────
  {
    slug: "data-analyst",
    label: "Data Analyst",
    family: "data-analytics",
    group: "analytics-core",
  },
  {
    slug: "bi-analyst",
    label: "Business Intelligence Analyst",
    family: "data-analytics",
    group: "business-intelligence",
  },
  {
    slug: "business-analyst",
    label: "Business Analyst",
    family: "data-analytics",
    group: "analytics-core",
  },
  {
    slug: "marketing-analyst",
    label: "Marketing Analyst",
    family: "data-analytics",
    group: "marketing-analytics",
  },
  {
    slug: "financial-analyst",
    label: "Financial Analyst",
    family: "data-analytics",
    group: "financial-analytics",
  },
  {
    slug: "reporting-analyst",
    label: "Reporting Analyst",
    family: "data-analytics",
    group: "reporting",
  },
  {
    slug: "analytics-engineer",
    label: "Analytics Engineer",
    family: "data-analytics",
    group: "analytics-engineering",
  },

  // ─────────────────────────────────────────────
  // Machine Learning & AI
  // ─────────────────────────────────────────────
  {
    slug: "machine-learning-engineer",
    label: "Machine Learning Engineer",
    family: "machine-learning",
    group: "ml-engineering",
  },
  {
    slug: "ai-engineer",
    label: "AI Engineer",
    family: "machine-learning",
    group: "ml-engineering",
  },
  {
    slug: "mlops-engineer",
    label: "MLOps Engineer",
    family: "machine-learning",
    group: "mlops",
  },

  // ─────────────────────────────────────────────
  // Product
  // ─────────────────────────────────────────────
  {
    slug: "product-manager",
    label: "Product Manager",
    family: "product",
    group: "product-management",
  },
  {
    slug: "technical-product-manager",
    label: "Technical Product Manager",
    family: "product",
    group: "product-management",
  },
  {
    slug: "associate-product-manager",
    label: "Associate Product Manager",
    family: "product",
    group: "product-management",
  },
  {
    slug: "senior-product-manager",
    label: "Senior Product Manager",
    family: "product",
    group: "product-management",
  },
  {
    slug: "product-analyst",
    label: "Product Analyst",
    family: "product",
    group: "product-analytics",
  },

  // ─────────────────────────────────────────────
  // Design
  // ─────────────────────────────────────────────
  {
    slug: "ui-designer",
    label: "UI Designer",
    family: "design",
    group: "ui-design",
  },
  {
    slug: "ux-designer",
    label: "UX Designer",
    family: "design",
    group: "ux-design",
  },
  {
    slug: "product-designer",
    label: "Product Designer",
    family: "design",
    group: "product-design",
  },
  {
    slug: "visual-designer",
    label: "Visual Designer",
    family: "design",
    group: "visual-design",
  },
  {
    slug: "ux-writer",
    label: "UX Writer",
    family: "design",
    group: "content-design",
  },

  // ─────────────────────────────────────────────
  // Marketing
  // ─────────────────────────────────────────────
  {
    slug: "growth-marketer",
    label: "Growth Marketer",
    family: "marketing",
    group: "growth",
  },
  {
    slug: "seo-specialist",
    label: "SEO Specialist",
    family: "marketing",
    group: "seo",
  },
  {
    slug: "content-writer",
    label: "Content Writer",
    family: "marketing",
    group: "content",
  },
  {
    slug: "copywriter",
    label: "Copywriter",
    family: "marketing",
    group: "content",
  },
  {
    slug: "social-media-manager",
    label: "Social Media Manager",
    family: "marketing",
    group: "social-media",
  },
  {
    slug: "marketing-manager",
    label: "Marketing Manager",
    family: "marketing",
    group: "general-marketing",
  },
  {
    slug: "email-marketer",
    label: "Email Marketer",
    family: "marketing",
    group: "lifecycle",
  },
  {
    slug: "performance-marketer",
    label: "Performance Marketer",
    family: "marketing",
    group: "paid-ads",
  },

  // ─────────────────────────────────────────────
  // Business Operations
  // ─────────────────────────────────────────────
  {
    slug: "project-manager",
    label: "Project Manager",
    family: "business-operations",
    group: "project-management",
  },
  {
    slug: "program-manager",
    label: "Program Manager",
    family: "business-operations",
    group: "program-management",
  },
  {
    slug: "operations-manager",
    label: "Operations Manager",
    family: "business-operations",
    group: "operations",
  },
  {
    slug: "business-operations",
    label: "Business Operations",
    family: "business-operations",
    group: "operations",
  },
  {
    slug: "scrum-master",
    label: "Scrum Master",
    family: "business-operations",
    group: "delivery",
  },
  {
    slug: "virtual-assistant",
    label: "Virtual Assistant",
    family: "business-operations",
    group: "assistant",
  },

  // ─────────────────────────────────────────────
  // Customer Success
  // ─────────────────────────────────────────────
  {
    slug: "customer-success-manager",
    label: "Customer Success Manager",
    family: "customer-success",
    group: "success-management",
  },
  {
    slug: "customer-support-specialist",
    label: "Customer Support Specialist",
    family: "customer-success",
    group: "support",
  },
  {
    slug: "technical-support-engineer",
    label: "Technical Support Engineer",
    family: "customer-success",
    group: "support-technical",
  },
  {
    slug: "customer-experience-manager",
    label: "Customer Experience Manager",
    family: "customer-success",
    group: "cx",
  },

  // ─────────────────────────────────────────────
  // Sales
  // ─────────────────────────────────────────────
  {
    slug: "sales-development-representative",
    label: "Sales Development Representative",
    family: "sales",
    group: "sdr",
  },
  {
    slug: "account-executive",
    label: "Account Executive",
    family: "sales",
    group: "closing",
  },
  {
    slug: "account-manager",
    label: "Account Manager",
    family: "sales",
    group: "account-management",
  },
  {
    slug: "sales-representative",
    label: "Sales Representative",
    family: "sales",
    group: "general-sales",
  },
  {
    slug: "business-development-representative",
    label: "Business Development Representative",
    family: "sales",
    group: "bdr",
  },
  {
    slug: "sales-engineer",
    label: "Sales Engineer",
    family: "sales",
    group: "sales-engineering",
  },

  // ─────────────────────────────────────────────
  // Infrastructure & IT
  // ─────────────────────────────────────────────
  {
    slug: "system-administrator",
    label: "System Administrator",
    family: "infrastructure-it",
    group: "sysadmin",
  },
  {
    slug: "network-engineer",
    label: "Network Engineer",
    family: "infrastructure-it",
    group: "networking",
  },
  {
    slug: "it-support-specialist",
    label: "IT Support Specialist",
    family: "infrastructure-it",
    group: "it-support",
  },
  {
    slug: "cybersecurity-analyst",
    label: "Cybersecurity Analyst",
    family: "infrastructure-it",
    group: "security",
  },
  {
    slug: "helpdesk-technician",
    label: "Helpdesk Technician",
    family: "infrastructure-it",
    group: "it-support",
  },
];
