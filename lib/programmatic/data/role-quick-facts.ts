/**
 * Quick Facts v2 - Static Config-Based Approach
 * Type-safe, synchronous data for sidebar quick facts
 */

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
 * Returns empty array if role not found
 */
export function getQuickFactsForRole(slug: string): RoleQuickFact[] {
  return ROLE_QUICK_FACTS[slug] ?? [];
}
