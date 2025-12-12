export type RemoteJobsConfigItem = {
  slug: string; // "javascript"
  label: string; // "JavaScript"
  type: "skill" | "category";
  keywords: string[]; // kata kunci untuk filter di kolom jobs.skills / title
  description?: string; // optional, untuk metadata & intro
};

export const remoteJobsConfig: RemoteJobsConfigItem[] = [
  // === SKILLS ===
  {
    slug: "javascript",
    label: "JavaScript",
    type: "skill",
    keywords: ["javascript", "js"],
    description: "Find remote JavaScript jobs from verified companies worldwide.",
  },
  {
    slug: "typescript",
    label: "TypeScript",
    type: "skill",
    keywords: ["typescript", "ts"],
    description: "Find remote TypeScript jobs from verified companies worldwide.",
  },
  {
    slug: "react",
    label: "React",
    type: "skill",
    keywords: ["react", "react.js", "reactjs"],
    description: "Find remote React jobs from verified companies worldwide.",
  },
  {
    slug: "nodejs",
    label: "Node.js",
    type: "skill",
    keywords: ["node.js", "nodejs", "node"],
    description: "Find remote Node.js jobs from verified companies worldwide.",
  },
  {
    slug: "nextjs",
    label: "Next.js",
    type: "skill",
    keywords: ["next.js", "nextjs"],
    description: "Find remote Next.js jobs from verified companies worldwide.",
  },
  {
    slug: "python",
    label: "Python",
    type: "skill",
    keywords: ["python"],
    description: "Find remote Python jobs from verified companies worldwide.",
  },
  {
    slug: "sql",
    label: "SQL",
    type: "skill",
    keywords: ["sql"],
    description: "Find remote SQL jobs from verified companies worldwide.",
  },
  {
    slug: "postgresql",
    label: "PostgreSQL",
    type: "skill",
    keywords: ["postgresql", "postgres"],
    description: "Find remote PostgreSQL jobs from verified companies worldwide.",
  },
  {
    slug: "mongodb",
    label: "MongoDB",
    type: "skill",
    keywords: ["mongodb", "mongo"],
    description: "Find remote MongoDB jobs from verified companies worldwide.",
  },
  {
    slug: "aws",
    label: "AWS",
    type: "skill",
    keywords: ["aws", "amazon web services"],
    description: "Find remote AWS jobs from verified companies worldwide.",
  },
  {
    slug: "docker",
    label: "Docker",
    type: "skill",
    keywords: ["docker"],
    description: "Find remote Docker jobs from verified companies worldwide.",
  },
  {
    slug: "kubernetes",
    label: "Kubernetes",
    type: "skill",
    keywords: ["kubernetes", "k8s"],
    description: "Find remote Kubernetes jobs from verified companies worldwide.",
  },
  {
    slug: "figma",
    label: "Figma",
    type: "skill",
    keywords: ["figma"],
    description: "Find remote Figma jobs from verified companies worldwide.",
  },
  {
    slug: "seo",
    label: "SEO",
    type: "skill",
    keywords: ["seo", "search engine optimization"],
    description: "Find remote SEO jobs from verified companies worldwide.",
  },
  {
    slug: "git",
    label: "Git",
    type: "skill",
    keywords: ["git"],
    description: "Find remote Git jobs from verified companies worldwide.",
  },
  {
    slug: "html",
    label: "HTML",
    type: "skill",
    keywords: ["html"],
    description: "Find remote HTML jobs from verified companies worldwide.",
  },
  {
    slug: "css",
    label: "CSS",
    type: "skill",
    keywords: ["css"],
    description: "Find remote CSS jobs from verified companies worldwide.",
  },
  {
    slug: "php",
    label: "PHP",
    type: "skill",
    keywords: ["php"],
    description: "Find remote PHP jobs from verified companies worldwide.",
  },
  {
    slug: "ruby",
    label: "Ruby",
    type: "skill",
    keywords: ["ruby", "ruby on rails", "rails"],
    description: "Find remote Ruby jobs from verified companies worldwide.",
  },
  {
    slug: "go",
    label: "Go",
    type: "skill",
    keywords: ["go", "golang"],
    description: "Find remote Go jobs from verified companies worldwide.",
  },
  {
    slug: "salesforce",
    label: "Salesforce",
    type: "skill",
    keywords: ["salesforce", "sfdc", "salesforce admin", "salesforce developer", "salesforce crm"],
    description: "Find remote Salesforce jobs from verified companies worldwide. Roles include Salesforce Admin, Developer, and CRM specialists.",
  },
  {
    slug: "outreach",
    label: "Outreach",
    type: "skill",
    keywords: ["outreach", "outreach.io", "sales outreach", "cold outreach"],
    description: "Find remote Outreach jobs from verified companies worldwide. Perfect for sales development and prospecting roles.",
  },
  {
    slug: "account-management",
    label: "Account Management",
    type: "skill",
    keywords: ["account management", "account manager", "key account manager", "account executive"],
    description: "Find remote Account Management jobs from verified companies worldwide. Build relationships and grow customer accounts.",
  },
  {
    slug: "customer-relationship-management",
    label: "Customer Relationship Management",
    type: "skill",
    keywords: ["customer relationship management", "crm", "crm management", "customer success", "relationship management"],
    description: "Find remote Customer Relationship Management (CRM) jobs from verified companies worldwide. Manage and grow customer relationships.",
  },

  // === CATEGORIES ===
  {
    slug: "developer",
    label: "Developer",
    type: "category",
    keywords: ["developer", "software developer", "software engineer", "programmer"],
    description: "Find curated remote developer jobs from verified companies worldwide.",
  },
  {
    slug: "design-creative",
    label: "Design & Creative",
    type: "category",
    keywords: ["designer", "design", "ui", "ux", "product design", "ui/ux"],
    description: "Find curated remote design & creative jobs from verified companies worldwide.",
  },
  {
    slug: "customer-support",
    label: "Customer Support",
    type: "category",
    keywords: ["support", "customer support", "customer service", "customer success"],
    description: "Find curated remote customer support jobs from verified companies worldwide.",
  },
  {
    slug: "product-manager",
    label: "Product Manager",
    type: "category",
    keywords: ["product manager", "product owner", "pm", "product lead"],
    description: "Find curated remote product manager jobs from verified companies worldwide.",
  },
  {
    slug: "marketing",
    label: "Marketing",
    type: "category",
    keywords: ["marketing", "growth", "content", "seo", "demand gen", "digital marketing"],
    description: "Find curated remote marketing jobs from verified companies worldwide.",
  },
  {
    slug: "sales",
    label: "Sales",
    type: "category",
    keywords: ["sales", "account executive", "ae", "sdr", "bdr", "business development"],
    description: "Find curated remote sales jobs from verified companies worldwide.",
  },
  {
    slug: "data-analytics",
    label: "Data & Analytics",
    type: "category",
    keywords: ["data", "analytics", "data scientist", "data engineer", "data analyst"],
    description: "Find curated remote data & analytics jobs from verified companies worldwide.",
  },
  {
    slug: "devops-infrastructure",
    label: "DevOps & Infrastructure",
    type: "category",
    keywords: ["devops", "infrastructure", "platform engineer", "sre"],
    description: "Find curated remote DevOps & infrastructure jobs from verified companies worldwide.",
  },
  {
    slug: "finance-accounting",
    label: "Finance & Accounting",
    type: "category",
    keywords: ["finance", "accounting", "financial analyst"],
    description: "Find curated remote finance & accounting jobs from verified companies worldwide.",
  },
  {
    slug: "hr-recruiting",
    label: "HR & Recruiting",
    type: "category",
    keywords: ["hr", "recruiter", "recruiting", "talent acquisition"],
    description: "Find curated remote HR & recruiting jobs from verified companies worldwide.",
  },
  {
    slug: "content-copywriting",
    label: "Content & Copywriting",
    type: "category",
    keywords: ["content", "copywriter", "copywriting", "content writer", "content strategy"],
    description: "Find curated remote content & copywriting jobs from verified companies worldwide.",
  },
  {
    slug: "executive-assistant",
    label: "Executive & Virtual Assistant",
    type: "category",
    keywords: ["assistant", "executive assistant", "virtual assistant", "va"],
    description: "Find curated remote executive & virtual assistant jobs from verified companies worldwide.",
  },
  {
    slug: "operations-admin",
    label: "Operations & Admin",
    type: "category",
    keywords: ["operations", "admin", "administrative", "business operations"],
    description: "Find curated remote operations & admin jobs from verified companies worldwide.",
  },
];

/**
 * Get a remote jobs config item by slug
 */
export function getRemoteJobsConfigBySlug(slug: string): RemoteJobsConfigItem | null {
  return remoteJobsConfig.find((item) => item.slug === slug) ?? null;
}

/**
 * Get slug for a skill label
 * First tries to find exact match in config, then falls back to slugify
 */
export function getSlugForSkillLabel(label: string): string {
  const normalizedLabel = label.trim();
  
  // Try to find exact match in config (by label or keywords)
  const direct = remoteJobsConfig.find(
    (item) =>
      item.type === "skill" &&
      (item.label.toLowerCase() === normalizedLabel.toLowerCase() ||
        item.keywords.some((k) => k.toLowerCase() === normalizedLabel.toLowerCase()))
  );

  if (direct) return direct.slug;

  // Fallback: slugify the label
  return normalizedLabel
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-");
}

/**
 * Create a fallback config item from a slug
 * Used when slug is not found in remoteJobsConfig
 * Converts slug like "account-management" to label "Account Management"
 */
export function createFallbackRemoteJobsConfigFromSlug(
  slug: string
): RemoteJobsConfigItem {
  // Convert slug to readable label
  // Example: "account-management" -> "Account Management"
  const label =
    slug
      .split("-")
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(" ") || "Remote Jobs";

  // Generate keywords from slug and label
  const slugAsWords = slug.replace(/-/g, " ");
  const keywords = [
    label, // "Account Management"
    label.toLowerCase(), // "account management"
    slugAsWords, // "account management" (from slug)
  ];

  // Remove duplicates
  const uniqueKeywords = Array.from(new Set(keywords));

  return {
    slug,
    label,
    type: "skill",
    keywords: uniqueKeywords,
    description: `Explore remote ${label} jobs from verified companies, updated daily on WorkAnywhere.pro.`,
  };
}

/**
 * Get remote jobs config by slug, or create fallback if not found
 * This ensures all slugs are valid and pages don't 404
 */
export function getRemoteJobsConfigOrFallback(
  slug: string
): RemoteJobsConfigItem {
  const existing = getRemoteJobsConfigBySlug(slug);
  if (existing) return existing;
  return createFallbackRemoteJobsConfigFromSlug(slug);
}

/**
 * PHASE 40: SKILL & CATEGORY ALLOWLIST
 * Set of all valid skill and category slugs from curated config
 */
export const SKILL_CATEGORY_SLUG_SET = new Set(
  remoteJobsConfig.map((item) => item.slug)
);

