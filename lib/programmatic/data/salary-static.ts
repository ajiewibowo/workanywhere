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
