// lib/programmatic/data/category-alias-map.ts
// SAFE FILE — digunakan hanya untuk fallback category resolution

/**
 * Alias → canonical category slug mapping
 * Digunakan untuk memperbaiki broken footer URLs seperti:
 * - /remote-jobs/developer
 * - /remote-jobs/marketing
 * - /remote-jobs/sales
 * - /remote-jobs/customer-support
 * - /remote-jobs/data-analytics
 * dll
 */

export const categoryAliasMap: Record<string, string> = {
  // Developer cluster
  "developer": "developer",
  "remote-developer": "developer",
  "software-dev": "developer",
  "software-developer": "developer",

  // Design & Creative cluster
  "design-creative": "design-creative",
  "design": "design-creative",
  "creative": "design-creative",
  "ui-ux": "design-creative",
  "ux-ui": "design-creative",

  // Customer Support
  "customer-support": "customer-support",
  "support": "customer-support",

  // Product Manager
  "product-manager": "product-manager",
  "product": "product-manager",

  // Marketing
  "marketing": "marketing",
  "growth-marketing": "marketing",

  // Sales
  "sales": "sales",
  "account-executive": "sales",

  // Data & Analytics
  "data-analytics": "data-analytics",
  "data": "data-analytics",
  "analytics": "data-analytics",

  // DevOps & Infrastructure
  "devops": "devops",
  "devops-infrastructure": "devops",
  "infrastructure": "devops",

  // Finance & Accounting
  "finance-accounting": "finance-accounting",
  "finance": "finance-accounting",
  "accounting": "finance-accounting",

  // HR & Recruiting
  "hr-recruiting": "hr-recruiting",
  "hr": "hr-recruiting",
  "recruiting": "hr-recruiting",

  // Content & Copywriting
  "content-copywriting": "content-copywriting",
  "content": "content-copywriting",
  "copywriting": "content-copywriting",

  // Executive & Virtual Assistant
  "executive-virtual-assistant": "executive-virtual-assistant",
  "virtual-assistant": "executive-virtual-assistant",
  "assistant": "executive-virtual-assistant",

  // Operations & Admin
  "operations-admin": "operations-admin",
  "operations": "operations-admin",
  "admin": "operations-admin",
};

