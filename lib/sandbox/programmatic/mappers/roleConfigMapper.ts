import type { RoleBaseConfig } from "../types";
import { slugify } from "../helpers/stringHelpers";

/**
 * Mock data untuk role base configs
 * Di production, ini bisa diganti dengan query ke database
 */
const ROLE_BASE_CONFIGS: RoleBaseConfig[] = [
  {
    role: "data entry",
    category: "administrative",
    seniorityHint: "entry-level",
  },
  {
    role: "virtual assistant",
    category: "administrative",
    seniorityHint: "mid-level",
  },
  {
    role: "customer support",
    category: "customer-service",
    seniorityHint: "entry-to-mid",
  },
  {
    role: "software engineer",
    category: "engineering",
    seniorityHint: "mid-to-senior",
    keywords: [
      "remote software engineer",
      "backend developer",
      "frontend developer",
      "fullstack engineer",
      "remote software engineer jobs",
      "remote developer positions",
    ],
  },
  {
    role: "product manager",
    category: "product",
    seniorityHint: "mid-to-senior",
    keywords: [
      "remote product manager",
      "product owner",
      "product strategy",
      "product discovery",
      "remote product manager jobs",
      "remote product positions",
    ],
  },
  {
    role: "sales representative",
    category: "sales",
    seniorityHint: "junior-to-mid",
    keywords: [
      "remote sales jobs",
      "sales representative",
      "account executive",
      "closing deals",
      "remote sales positions",
      "remote sales opportunities",
    ],
  },
  {
    role: "marketing specialist",
    category: "marketing",
    seniorityHint: "junior-to-mid",
    keywords: [
      "remote marketing jobs",
      "digital marketing",
      "performance marketing",
      "growth marketing",
      "remote marketing positions",
      "remote marketing opportunities",
    ],
  },
  {
    role: "social media manager",
    category: "marketing",
    seniorityHint: "junior-to-mid",
    keywords: [
      "social media manager",
      "content calendar",
      "social media strategy",
      "instagram marketing",
      "tiktok marketing",
      "twitter marketing",
      "remote social media jobs",
    ],
  },
  {
    role: "copywriter",
    category: "content-creative",
    seniorityHint: "junior-to-mid",
    keywords: [
      "remote copywriter",
      "sales copy",
      "landing page copy",
      "email copywriting",
      "remote copywriter jobs",
      "remote writing positions",
    ],
  },
  {
    role: "customer success manager",
    category: "customer",
    seniorityHint: "mid-to-senior",
    keywords: [
      "customer success manager",
      "b2b saas",
      "onboarding",
      "account management",
      "remote customer success jobs",
      "remote cs positions",
    ],
  },
];

/**
 * Get base config untuk role tertentu
 * Returns null jika role tidak ditemukan
 */
export function getRoleBaseConfig(role: string): RoleBaseConfig | null {
  const config = ROLE_BASE_CONFIGS.find(
    (c) => slugify(c.role) === slugify(role)
  );

  return config || null;
}

/**
 * Get all role base configs
 * Returns array of all supported role configurations
 */
export function getAllRoleBaseConfigs(): RoleBaseConfig[] {
  return ROLE_BASE_CONFIGS;
}

/**
 * Get list of supported role names
 * Returns array of role strings
 */
export function getSupportedRoles(): string[] {
  return ROLE_BASE_CONFIGS.map((config) => config.role);
}

