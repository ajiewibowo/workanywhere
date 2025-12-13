/**
 * Static Salary Dataset for Programmatic Role Pages
 * Data source: Market averages for global remote positions (2024-2025)
 */

import type { ProgrammaticRoleSlug } from "../types";

export type SalaryPeriod = "year" | "month";
export type SalaryCurrency = "USD";

export interface RoleSalaryRange {
  min: number;
  max: number;
  currency: SalaryCurrency;
  period: SalaryPeriod;
  region: string;
}

/**
 * Static salary ranges per role slug
 * Based on global remote market estimates
 */
export const ROLE_SALARY_MAP: Record<ProgrammaticRoleSlug, RoleSalaryRange> = {
  // Entry-level / Support roles
  "data-entry": {
    min: 25000,
    max: 45000,
    currency: "USD",
    period: "year",
    region: "Global remote",
  },
  "virtual-assistant": {
    min: 30000,
    max: 55000,
    currency: "USD",
    period: "year",
    region: "Global remote",
  },
  "customer-support": {
    min: 35000,
    max: 60000,
    currency: "USD",
    period: "year",
    region: "Global remote",
  },

  // Engineering roles
  "software-engineer": {
    min: 80000,
    max: 180000,
    currency: "USD",
    period: "year",
    region: "Global remote",
  },
  "frontend-developer": {
    min: 70000,
    max: 160000,
    currency: "USD",
    period: "year",
    region: "Global remote",
  },
  "backend-developer": {
    min: 80000,
    max: 170000,
    currency: "USD",
    period: "year",
    region: "Global remote",
  },
  "fullstack-developer": {
    min: 85000,
    max: 175000,
    currency: "USD",
    period: "year",
    region: "Global remote",
  },
  "react-developer": {
    min: 75000,
    max: 165000,
    currency: "USD",
    period: "year",
    region: "Global remote",
  },
  "react-native-developer": {
    min: 75000,
    max: 160000,
    currency: "USD",
    period: "year",
    region: "Global remote",
  },
  "nodejs-developer": {
    min: 75000,
    max: 165000,
    currency: "USD",
    period: "year",
    region: "Global remote",
  },
  "python-developer": {
    min: 80000,
    max: 170000,
    currency: "USD",
    period: "year",
    region: "Global remote",
  },
  "golang-developer": {
    min: 85000,
    max: 180000,
    currency: "USD",
    period: "year",
    region: "Global remote",
  },

  // Mobile development
  "mobile-developer": {
    min: 75000,
    max: 165000,
    currency: "USD",
    period: "year",
    region: "Global remote",
  },
  "android-developer": {
    min: 70000,
    max: 160000,
    currency: "USD",
    period: "year",
    region: "Global remote",
  },
  "ios-developer": {
    min: 75000,
    max: 170000,
    currency: "USD",
    period: "year",
    region: "Global remote",
  },

  // DevOps & Infrastructure
  "devops-engineer": {
    min: 90000,
    max: 185000,
    currency: "USD",
    period: "year",
    region: "Global remote",
  },
  "cloud-engineer": {
    min: 95000,
    max: 190000,
    currency: "USD",
    period: "year",
    region: "Global remote",
  },
  "site-reliability-engineer": {
    min: 100000,
    max: 200000,
    currency: "USD",
    period: "year",
    region: "Global remote",
  },
  "infrastructure-engineer": {
    min: 90000,
    max: 185000,
    currency: "USD",
    period: "year",
    region: "Global remote",
  },

  // Data roles
  "data-analyst": {
    min: 55000,
    max: 110000,
    currency: "USD",
    period: "year",
    region: "Global remote",
  },
  "data-engineer": {
    min: 90000,
    max: 180000,
    currency: "USD",
    period: "year",
    region: "Global remote",
  },

  // Product & Management
  "product-manager": {
    min: 90000,
    max: 180000,
    currency: "USD",
    period: "year",
    region: "Global remote",
  },
  "customer-success-manager": {
    min: 60000,
    max: 120000,
    currency: "USD",
    period: "year",
    region: "Global remote",
  },

  // Sales & Marketing
  "sales-representative": {
    min: 45000,
    max: 95000,
    currency: "USD",
    period: "year",
    region: "Global remote",
  },
  "marketing-specialist": {
    min: 50000,
    max: 100000,
    currency: "USD",
    period: "year",
    region: "Global remote",
  },
  "social-media-manager": {
    min: 45000,
    max: 90000,
    currency: "USD",
    period: "year",
    region: "Global remote",
  },
  "copywriter": {
    min: 45000,
    max: 95000,
    currency: "USD",
    period: "year",
    region: "Global remote",
  },

  // Additional Engineering roles (canonical variants)
  "frontend-engineer": {
    min: 70000,
    max: 160000,
    currency: "USD",
    period: "year",
    region: "Global remote",
  },
  "backend-engineer": {
    min: 80000,
    max: 170000,
    currency: "USD",
    period: "year",
    region: "Global remote",
  },
  "full-stack-developer": {
    min: 85000,
    max: 175000,
    currency: "USD",
    period: "year",
    region: "Global remote",
  },
  "full-stack-engineer": {
    min: 85000,
    max: 175000,
    currency: "USD",
    period: "year",
    region: "Global remote",
  },

  // QA & Testing
  "qa-engineer": {
    min: 55000,
    max: 100000,
    currency: "USD",
    period: "year",
    region: "Global remote",
  },
  "test-automation-engineer": {
    min: 65000,
    max: 115000,
    currency: "USD",
    period: "year",
    region: "Global remote",
  },

  // Data & AI roles
  "data-scientist": {
    min: 90000,
    max: 170000,
    currency: "USD",
    period: "year",
    region: "Global remote",
  },
  "machine-learning-engineer": {
    min: 100000,
    max: 175000,
    currency: "USD",
    period: "year",
    region: "Global remote",
  },
  "ai-engineer": {
    min: 105000,
    max: 180000,
    currency: "USD",
    period: "year",
    region: "Global remote",
  },
  "analytics-engineer": {
    min: 70000,
    max: 130000,
    currency: "USD",
    period: "year",
    region: "Global remote",
  },
  "business-analyst": {
    min: 60000,
    max: 110000,
    currency: "USD",
    period: "year",
    region: "Global remote",
  },
  "business-intelligence-analyst": {
    min: 65000,
    max: 115000,
    currency: "USD",
    period: "year",
    region: "Global remote",
  },

  // Security
  "security-engineer": {
    min: 95000,
    max: 170000,
    currency: "USD",
    period: "year",
    region: "Global remote",
  },

  // Product & Design
  "technical-product-manager": {
    min: 95000,
    max: 185000,
    currency: "USD",
    period: "year",
    region: "Global remote",
  },
  "project-manager": {
    min: 70000,
    max: 130000,
    currency: "USD",
    period: "year",
    region: "Global remote",
  },
  "program-manager": {
    min: 80000,
    max: 145000,
    currency: "USD",
    period: "year",
    region: "Global remote",
  },
  "ui-ux-designer": {
    min: 65000,
    max: 120000,
    currency: "USD",
    period: "year",
    region: "Global remote",
  },
  "ux-designer": {
    min: 65000,
    max: 115000,
    currency: "USD",
    period: "year",
    region: "Global remote",
  },
  "ui-designer": {
    min: 60000,
    max: 105000,
    currency: "USD",
    period: "year",
    region: "Global remote",
  },
  "product-designer": {
    min: 70000,
    max: 125000,
    currency: "USD",
    period: "year",
    region: "Global remote",
  },
  "ux-researcher": {
    min: 70000,
    max: 120000,
    currency: "USD",
    period: "year",
    region: "Global remote",
  },

  // Marketing
  "digital-marketer": {
    min: 50000,
    max: 95000,
    currency: "USD",
    period: "year",
    region: "Global remote",
  },
  "growth-marketer": {
    min: 60000,
    max: 110000,
    currency: "USD",
    period: "year",
    region: "Global remote",
  },
  "performance-marketer": {
    min: 55000,
    max: 105000,
    currency: "USD",
    period: "year",
    region: "Global remote",
  },
  "seo-specialist": {
    min: 45000,
    max: 90000,
    currency: "USD",
    period: "year",
    region: "Global remote",
  },
  "content-marketer": {
    min: 45000,
    max: 85000,
    currency: "USD",
    period: "year",
    region: "Global remote",
  },
  "email-marketer": {
    min: 45000,
    max: 85000,
    currency: "USD",
    period: "year",
    region: "Global remote",
  },

  // Business & Sales
  "operations-manager": {
    min: 70000,
    max: 125000,
    currency: "USD",
    period: "year",
    region: "Global remote",
  },
  "account-manager": {
    min: 55000,
    max: 105000,
    currency: "USD",
    period: "year",
    region: "Global remote",
  },
  "sales-manager": {
    min: 65000,
    max: 130000,
    currency: "USD",
    period: "year",
    region: "Global remote",
  },
  "business-development-manager": {
    min: 60000,
    max: 120000,
    currency: "USD",
    period: "year",
    region: "Global remote",
  },
  "revenue-operations-manager": {
    min: 75000,
    max: 140000,
    currency: "USD",
    period: "year",
    region: "Global remote",
  },
  "partnerships-manager": {
    min: 65000,
    max: 125000,
    currency: "USD",
    period: "year",
    region: "Global remote",
  },
  "sales-operations-manager": {
    min: 70000,
    max: 130000,
    currency: "USD",
    period: "year",
    region: "Global remote",
  },

  // Support & Admin
  "customer-support-specialist": {
    min: 35000,
    max: 65000,
    currency: "USD",
    period: "year",
    region: "Global remote",
  },
  "technical-support-engineer": {
    min: 50000,
    max: 90000,
    currency: "USD",
    period: "year",
    region: "Global remote",
  },
  "executive-assistant": {
    min: 45000,
    max: 80000,
    currency: "USD",
    period: "year",
    region: "Global remote",
  },

  // Finance & People
  "financial-analyst": {
    min: 60000,
    max: 115000,
    currency: "USD",
    period: "year",
    region: "Global remote",
  },
  "accountant": {
    min: 50000,
    max: 95000,
    currency: "USD",
    period: "year",
    region: "Global remote",
  },
  "technical-recruiter": {
    min: 55000,
    max: 105000,
    currency: "USD",
    period: "year",
    region: "Global remote",
  },
};

/**
 * Get salary range for a specific role
 * @param slug - The role slug
 * @returns Salary range or null if not found
 */
export function getRoleSalary(slug: string): RoleSalaryRange | null {
  if (slug in ROLE_SALARY_MAP) {
    return ROLE_SALARY_MAP[slug as ProgrammaticRoleSlug];
  }
  return null;
}
