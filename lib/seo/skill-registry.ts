export type SkillStatus = "RAW" | "CANDIDATE" | "PROMOTED";

export interface SkillMeta {
  slug: string;
  status: SkillStatus;
  note?: string;
}

export const SKILL_REGISTRY: Record<string, SkillMeta> = {
  // Programming languages
  JavaScript: { slug: "javascript", status: "PROMOTED" },
  TypeScript: { slug: "typescript", status: "PROMOTED" },
  Python: { slug: "python", status: "PROMOTED" },
  Java: { slug: "java", status: "PROMOTED" },
  Go: { slug: "go", status: "PROMOTED" },
  Ruby: { slug: "ruby", status: "PROMOTED" },
  PHP: { slug: "php", status: "PROMOTED" },
  "C#": { slug: "c-sharp", status: "PROMOTED" },
  "C++": { slug: "c-plus-plus", status: "PROMOTED" },
  Rust: { slug: "rust", status: "PROMOTED" },
  Kotlin: { slug: "kotlin", status: "PROMOTED" },
  Swift: { slug: "swift", status: "PROMOTED" },
  Scala: { slug: "scala", status: "PROMOTED" },

  // Frontend & UI
  React: { slug: "react", status: "PROMOTED" },
  "Next.js": { slug: "nextjs", status: "PROMOTED" },
  Vue: { slug: "vue", status: "PROMOTED" },
  Angular: { slug: "angular", status: "PROMOTED" },
  Svelte: { slug: "svelte", status: "PROMOTED" },
  "Tailwind CSS": { slug: "tailwind-css", status: "PROMOTED" },
  HTML: { slug: "html", status: "PROMOTED" },
  CSS: { slug: "css", status: "PROMOTED" },

  // Backend & API
  "Node.js": { slug: "nodejs", status: "PROMOTED" },
  Django: { slug: "django", status: "PROMOTED" },
  Flask: { slug: "flask", status: "PROMOTED" },
  Spring: { slug: "spring", status: "PROMOTED" },
  "Spring Boot": { slug: "spring-boot", status: "PROMOTED" },
  Laravel: { slug: "laravel", status: "PROMOTED" },
  Rails: { slug: "rails", status: "PROMOTED" },
  Express: { slug: "express", status: "PROMOTED" },
  NestJS: { slug: "nestjs", status: "PROMOTED" },
  GraphQL: { slug: "graphql", status: "PROMOTED" },
  "REST API": { slug: "rest-api", status: "PROMOTED" },

  // Cloud & Infra
  AWS: { slug: "aws", status: "PROMOTED" },
  GCP: { slug: "gcp", status: "PROMOTED" },
  Azure: { slug: "azure", status: "PROMOTED" },
  Docker: { slug: "docker", status: "PROMOTED" },
  Kubernetes: { slug: "kubernetes", status: "PROMOTED" },
  Terraform: { slug: "terraform", status: "PROMOTED" },
  Ansible: { slug: "ansible", status: "PROMOTED" },

  // Databases & data
  PostgreSQL: { slug: "postgresql", status: "PROMOTED" },
  MySQL: { slug: "mysql", status: "PROMOTED" },
  MongoDB: { slug: "mongodb", status: "PROMOTED" },
  Redis: { slug: "redis", status: "PROMOTED" },
  Elasticsearch: { slug: "elasticsearch", status: "PROMOTED" },
  Snowflake: { slug: "snowflake", status: "PROMOTED" },
  BigQuery: { slug: "bigquery", status: "PROMOTED" },

  // DevOps / tooling
  "CI/CD": { slug: "ci-cd", status: "PROMOTED" },
  "GitHub Actions": { slug: "github-actions", status: "PROMOTED" },
  "GitLab CI": { slug: "gitlab-ci", status: "PROMOTED" },
  Jenkins: { slug: "jenkins", status: "PROMOTED" },
  Datadog: { slug: "datadog", status: "PROMOTED" },
  "New Relic": { slug: "new-relic", status: "PROMOTED" },
  Sentry: { slug: "sentry", status: "PROMOTED" },

  // Data / AI (limited)
  "Machine Learning": { slug: "machine-learning", status: "PROMOTED" },
  "Data Science": { slug: "data-science", status: "PROMOTED" },
  Pandas: { slug: "pandas", status: "PROMOTED" },
  NumPy: { slug: "numpy", status: "PROMOTED" },
  TensorFlow: { slug: "tensorflow", status: "PROMOTED" },
  PyTorch: { slug: "pytorch", status: "PROMOTED" },
};

/**
 * Get skill metadata from the registry
 * Returns null if skill is not found in the registry
 */
export function getSkillMeta(skillLabel: string): SkillMeta | null {
  return SKILL_REGISTRY[skillLabel] ?? null;
}
