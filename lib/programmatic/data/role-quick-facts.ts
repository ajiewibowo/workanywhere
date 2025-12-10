/**
 * Quick Facts v2 - Static Config-Based Approach
 * Type-safe, synchronous data for sidebar quick facts
 */

import { rolesConfig } from "./roles.config";

export type QuickFactSeverity = "neutral" | "good" | "warning";

export type QuickFactIcon =
  | "salary"
  | "demand"
  | "trend"
  | "tech"
  | "remote"
  | "seniority";

export interface RoleQuickFact {
  id: string;
  label: string;
  value: string;
  tag?: string;
  severity?: QuickFactSeverity;
  icon?: QuickFactIcon;
}

export type RoleQuickFactsMap = Record<string, RoleQuickFact[]>;

/**
 * Static Quick Facts Config
 * Minimal config for 3 priority roles: backend-developer, software-engineer, cloud-engineer
 */
export const ROLE_QUICK_FACTS: RoleQuickFactsMap = {
  "backend-developer": [
    {
      id: "salary",
      label: "Salary range",
      value: "$80,000 – $170,000 (USD, global remote)",
      icon: "salary",
      severity: "good",
    },
    {
      id: "demand",
      label: "Active remote roles",
      value: "175 open roles",
      icon: "demand",
      tag: "High demand",
      severity: "good",
    },
    {
      id: "trend",
      label: "Market trend",
      value: "Trending up (last 30 days)",
      icon: "trend",
      severity: "good",
    },
    {
      id: "tech",
      label: "Core tech",
      value: "Node.js · Python · PostgreSQL · Docker",
      icon: "tech",
      severity: "neutral",
    },
    {
      id: "remote",
      label: "Remote work",
      value: "100% remote-friendly",
      icon: "remote",
      severity: "good",
    },
    {
      id: "seniority",
      label: "Seniority level",
      value: "Mid–Senior level",
      icon: "seniority",
      severity: "neutral",
    },
  ],
  "software-engineer": [
    {
      id: "salary",
      label: "Salary range",
      value: "$75,000 – $180,000 (USD, global remote)",
      icon: "salary",
      severity: "good",
    },
    {
      id: "demand",
      label: "Active remote roles",
      value: "240 open roles",
      icon: "demand",
      tag: "High demand",
      severity: "good",
    },
    {
      id: "trend",
      label: "Market trend",
      value: "Trending up (last 30 days)",
      icon: "trend",
      severity: "good",
    },
    {
      id: "tech",
      label: "Core tech",
      value: "JavaScript · React · Python · AWS",
      icon: "tech",
      severity: "neutral",
    },
    {
      id: "remote",
      label: "Remote work",
      value: "100% remote-friendly",
      icon: "remote",
      severity: "good",
    },
    {
      id: "seniority",
      label: "Seniority level",
      value: "Entry–Senior level",
      icon: "seniority",
      severity: "neutral",
    },
    {
      id: "versatility",
      label: "Versatility",
      value: "Broad skill set (frontend + backend + ops)",
      icon: "tech",
      severity: "good",
    },
  ],
  "product-manager": [
    {
      id: "salary",
      label: "Salary range",
      value: "$90,000 – $180,000 (USD, global remote)",
      icon: "salary",
      severity: "good",
    },
    {
      id: "demand",
      label: "Active remote roles",
      value: "200 open roles",
      icon: "demand",
      tag: "High demand",
      severity: "good",
    },
    {
      id: "trend",
      label: "Market trend",
      value: "Trending up (last 30 days)",
      icon: "trend",
      severity: "good",
    },
    {
      id: "tech",
      label: "Core focus",
      value: "Roadmaps · Strategy · User research · Analytics",
      icon: "tech",
      severity: "neutral",
    },
    {
      id: "remote",
      label: "Remote work",
      value: "100% remote-friendly",
      icon: "remote",
      severity: "good",
    },
    {
      id: "seniority",
      label: "Seniority level",
      value: "Mid–Senior level",
      icon: "seniority",
      severity: "neutral",
    },
  ],
  "cloud-engineer": [
    {
      id: "salary",
      label: "Salary range",
      value: "$90,000 – $185,000 (USD, global remote)",
      icon: "salary",
      severity: "good",
    },
    {
      id: "demand",
      label: "Active remote roles",
      value: "140 open roles",
      icon: "demand",
      tag: "High demand",
      severity: "good",
    },
    {
      id: "trend",
      label: "Market trend",
      value: "Trending up (last 30 days)",
      icon: "trend",
      severity: "good",
    },
    {
      id: "tech",
      label: "Core tech",
      value: "AWS · Kubernetes · Terraform · Docker",
      icon: "tech",
      severity: "neutral",
    },
    {
      id: "remote",
      label: "Remote work",
      value: "100% remote-friendly",
      icon: "remote",
      severity: "good",
    },
    {
      id: "seniority",
      label: "Seniority level",
      value: "Mid–Senior level",
      icon: "seniority",
      severity: "neutral",
    },
    {
      id: "growth",
      label: "Career growth",
      value: "High growth sector (cloud adoption accelerating)",
      icon: "trend",
      severity: "good",
    },
    {
      id: "certs",
      label: "Certifications",
      value: "AWS/Azure/GCP certs highly valued",
      icon: "tech",
      severity: "neutral",
    },
  ],
};

/**
 * Get quick facts for a specific role slug
 * 
 * Priority:
 * 1. If structured metrics exist (ROLE_QUICK_FACTS) → use them (e.g., Cloud Engineer)
 * 2. If quick_facts array exists in rolesConfig → convert to RoleQuickFact[]
 * 3. Otherwise → return empty array
 */
export function getQuickFactsForRole(slug: string): RoleQuickFact[] {
  // 1) Path lama – kalau ada structured metrics, tetap gunakan behaviour existing
  const structuredFacts = ROLE_QUICK_FACTS[slug];
  if (structuredFacts && structuredFacts.length > 0) {
    return structuredFacts;
  }

  // 2) Fallback – pakai quick_facts dari rolesConfig
  const config = rolesConfig[slug];
  const quickFacts = config?.quick_facts ?? [];

  if (!quickFacts.length) {
    return []; // genuinely no facts → return empty
  }

  // Convert string array to RoleQuickFact[] format
  return quickFacts.map((text, index) => ({
    id: `fact-${index}`,
    label: "", // Empty label for bullet-style facts
    value: text,
    severity: "neutral" as QuickFactSeverity,
  }));
}
