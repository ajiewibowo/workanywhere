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
  {
    slug: "angular",
    label: "Angular",
    type: "skill",
    keywords: ["angular", "angularjs", "angular.js"],
    description: "Find remote Angular jobs from verified companies worldwide.",
  },
  {
    slug: "ansible",
    label: "Ansible",
    type: "skill",
    keywords: ["ansible", "ansible automation", "configuration management"],
    description: "Find remote Ansible jobs from verified companies worldwide.",
  },
  {
    slug: "azure",
    label: "Azure",
    type: "skill",
    keywords: ["azure", "microsoft azure", "azure cloud"],
    description: "Find remote Azure jobs from verified companies worldwide.",
  },
  {
    slug: "bigquery",
    label: "BigQuery",
    type: "skill",
    keywords: ["bigquery", "google bigquery", "bigquery sql"],
    description: "Find remote BigQuery jobs from verified companies worldwide.",
  },
  {
    slug: "ci-cd",
    label: "CI/CD",
    type: "skill",
    keywords: ["ci/cd", "continuous integration", "continuous deployment", "cicd"],
    description: "Find remote CI/CD jobs from verified companies worldwide.",
  },
  {
    slug: "c-plus-plus",
    label: "C++",
    type: "skill",
    keywords: ["c++", "cpp", "c plus plus"],
    description: "Find remote C++ jobs from verified companies worldwide.",
  },
  {
    slug: "c-sharp",
    label: "C#",
    type: "skill",
    keywords: ["c#", "csharp", "c sharp", ".net"],
    description: "Find remote C# jobs from verified companies worldwide.",
  },
  {
    slug: "datadog",
    label: "Datadog",
    type: "skill",
    keywords: ["datadog", "data dog", "monitoring"],
    description: "Find remote Datadog jobs from verified companies worldwide.",
  },
  {
    slug: "data-science",
    label: "Data Science",
    type: "skill",
    keywords: ["data science", "data scientist", "data analysis"],
    description: "Find remote Data Science jobs from verified companies worldwide.",
  },
  {
    slug: "django",
    label: "Django",
    type: "skill",
    keywords: ["django", "django framework", "python django"],
    description: "Find remote Django jobs from verified companies worldwide.",
  },
  {
    slug: "elasticsearch",
    label: "Elasticsearch",
    type: "skill",
    keywords: ["elasticsearch", "elastic search", "elk"],
    description: "Find remote Elasticsearch jobs from verified companies worldwide.",
  },
  {
    slug: "express",
    label: "Express",
    type: "skill",
    keywords: ["express", "express.js", "expressjs", "node express"],
    description: "Find remote Express jobs from verified companies worldwide.",
  },
  {
    slug: "flask",
    label: "Flask",
    type: "skill",
    keywords: ["flask", "flask framework", "python flask"],
    description: "Find remote Flask jobs from verified companies worldwide.",
  },
  {
    slug: "gcp",
    label: "GCP",
    type: "skill",
    keywords: ["gcp", "google cloud platform", "google cloud"],
    description: "Find remote GCP jobs from verified companies worldwide.",
  },
  {
    slug: "github-actions",
    label: "GitHub Actions",
    type: "skill",
    keywords: ["github actions", "github ci", "gh actions"],
    description: "Find remote GitHub Actions jobs from verified companies worldwide.",
  },
  {
    slug: "gitlab-ci",
    label: "GitLab CI",
    type: "skill",
    keywords: ["gitlab ci", "gitlab cicd", "gitlab pipelines"],
    description: "Find remote GitLab CI jobs from verified companies worldwide.",
  },
  {
    slug: "graphql",
    label: "GraphQL",
    type: "skill",
    keywords: ["graphql", "graph ql", "api graphql"],
    description: "Find remote GraphQL jobs from verified companies worldwide.",
  },
  {
    slug: "java",
    label: "Java",
    type: "skill",
    keywords: ["java", "java development", "java programming"],
    description: "Find remote Java jobs from verified companies worldwide.",
  },
  {
    slug: "jenkins",
    label: "Jenkins",
    type: "skill",
    keywords: ["jenkins", "jenkins ci", "jenkins pipeline"],
    description: "Find remote Jenkins jobs from verified companies worldwide.",
  },
  {
    slug: "kotlin",
    label: "Kotlin",
    type: "skill",
    keywords: ["kotlin", "kotlin android", "kotlin development"],
    description: "Find remote Kotlin jobs from verified companies worldwide.",
  },
  {
    slug: "laravel",
    label: "Laravel",
    type: "skill",
    keywords: ["laravel", "laravel framework", "php laravel"],
    description: "Find remote Laravel jobs from verified companies worldwide.",
  },
  {
    slug: "machine-learning",
    label: "Machine Learning",
    type: "skill",
    keywords: ["machine learning", "ml", "ai ml"],
    description: "Find remote Machine Learning jobs from verified companies worldwide.",
  },
  {
    slug: "mysql",
    label: "MySQL",
    type: "skill",
    keywords: ["mysql", "my sql", "mysql database"],
    description: "Find remote MySQL jobs from verified companies worldwide.",
  },
  {
    slug: "nestjs",
    label: "NestJS",
    type: "skill",
    keywords: ["nestjs", "nest js", "nest.js"],
    description: "Find remote NestJS jobs from verified companies worldwide.",
  },
  {
    slug: "new-relic",
    label: "New Relic",
    type: "skill",
    keywords: ["new relic", "newrelic", "apm"],
    description: "Find remote New Relic jobs from verified companies worldwide.",
  },
  {
    slug: "numpy",
    label: "NumPy",
    type: "skill",
    keywords: ["numpy", "num py", "python numpy"],
    description: "Find remote NumPy jobs from verified companies worldwide.",
  },
  {
    slug: "pandas",
    label: "Pandas",
    type: "skill",
    keywords: ["pandas", "python pandas", "data analysis pandas"],
    description: "Find remote Pandas jobs from verified companies worldwide.",
  },
  {
    slug: "pytorch",
    label: "PyTorch",
    type: "skill",
    keywords: ["pytorch", "py torch", "pytorch ml"],
    description: "Find remote PyTorch jobs from verified companies worldwide.",
  },
  {
    slug: "rails",
    label: "Rails",
    type: "skill",
    keywords: ["rails", "ruby on rails", "ror"],
    description: "Find remote Rails jobs from verified companies worldwide.",
  },
  {
    slug: "redis",
    label: "Redis",
    type: "skill",
    keywords: ["redis", "redis cache", "redis database"],
    description: "Find remote Redis jobs from verified companies worldwide.",
  },
  {
    slug: "rest-api",
    label: "REST API",
    type: "skill",
    keywords: ["rest api", "rest", "restful", "api rest"],
    description: "Find remote REST API jobs from verified companies worldwide.",
  },
  {
    slug: "rust",
    label: "Rust",
    type: "skill",
    keywords: ["rust", "rustlang", "rust programming"],
    description: "Find remote Rust jobs from verified companies worldwide.",
  },
  {
    slug: "scala",
    label: "Scala",
    type: "skill",
    keywords: ["scala", "scala programming", "scala development"],
    description: "Find remote Scala jobs from verified companies worldwide.",
  },
  {
    slug: "sentry",
    label: "Sentry",
    type: "skill",
    keywords: ["sentry", "sentry.io", "error tracking"],
    description: "Find remote Sentry jobs from verified companies worldwide.",
  },
  {
    slug: "snowflake",
    label: "Snowflake",
    type: "skill",
    keywords: ["snowflake", "snowflake database", "data warehouse"],
    description: "Find remote Snowflake jobs from verified companies worldwide.",
  },
  {
    slug: "spring",
    label: "Spring",
    type: "skill",
    keywords: ["spring", "spring framework", "java spring"],
    description: "Find remote Spring jobs from verified companies worldwide.",
  },
  {
    slug: "spring-boot",
    label: "Spring Boot",
    type: "skill",
    keywords: ["spring boot", "springboot", "java spring boot"],
    description: "Find remote Spring Boot jobs from verified companies worldwide.",
  },
  {
    slug: "svelte",
    label: "Svelte",
    type: "skill",
    keywords: ["svelte", "svelte.js", "sveltekit"],
    description: "Find remote Svelte jobs from verified companies worldwide.",
  },
  {
    slug: "swift",
    label: "Swift",
    type: "skill",
    keywords: ["swift", "swift programming", "ios swift"],
    description: "Find remote Swift jobs from verified companies worldwide.",
  },
  {
    slug: "tailwind-css",
    label: "Tailwind CSS",
    type: "skill",
    keywords: ["tailwind css", "tailwind", "tailwindcss"],
    description: "Find remote Tailwind CSS jobs from verified companies worldwide.",
  },
  {
    slug: "tensorflow",
    label: "TensorFlow",
    type: "skill",
    keywords: ["tensorflow", "tensor flow", "tf"],
    description: "Find remote TensorFlow jobs from verified companies worldwide.",
  },
  {
    slug: "terraform",
    label: "Terraform",
    type: "skill",
    keywords: ["terraform", "terraform infrastructure", "iac"],
    description: "Find remote Terraform jobs from verified companies worldwide.",
  },
  {
    slug: "vue",
    label: "Vue",
    type: "skill",
    keywords: ["vue", "vue.js", "vuejs", "vue 3"],
    description: "Find remote Vue jobs from verified companies worldwide.",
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

