/**
 * Tech Icon Registry
 *
 * Maps normalized tech names to their icon metadata (label + SVG path).
 *
 * To add a new icon:
 * 1. Add the SVG file to /public/icons/tech/ (use lowercase-hyphen format)
 * 2. Add a new entry to TECH_ICON_REGISTRY below
 * 3. Add any aliases to aliasMap if needed
 */

export type TechIconMeta = {
  /** Normalized tech id (unique identifier) */
  id: string;
  /** Display label for UI */
  label: string;
  /** Category for grouping (optional) */
  category?: string;
  /** Path relative to /public */
  iconPath: string;
};

/**
 * Main registry: normalized key -> icon metadata
 * Keys must be lowercase with hyphens (e.g., "nextjs", "aws-glue")
 */
export const TECH_ICON_REGISTRY: Record<string, TechIconMeta> = {
  // Languages & Runtimes
  python: { id: "python", label: "Python", iconPath: "/icons/tech/python.svg" },
  typescript: { id: "typescript", label: "TypeScript", iconPath: "/icons/tech/typescript.svg" },
  javascript: { id: "javascript", label: "JavaScript", iconPath: "/icons/tech/javascript.svg" },
  nodejs: { id: "nodejs", label: "Node.js", iconPath: "/icons/tech/nodejs.svg" },
  go: { id: "go", label: "Go", iconPath: "/icons/tech/go.svg" },
  rust: { id: "rust", label: "Rust", iconPath: "/icons/tech/rust.svg" },

  // Frontend Frameworks
  react: { id: "react", label: "React", iconPath: "/icons/tech/react.svg" },
  nextjs: { id: "nextjs", label: "Next.js", iconPath: "/icons/tech/nextjs.svg" },
  vue: { id: "vue", label: "Vue.js", iconPath: "/icons/tech/vue.svg" },
  svelte: { id: "svelte", label: "Svelte", iconPath: "/icons/tech/svelte.svg" },
  tailwind: { id: "tailwind", label: "Tailwind CSS", iconPath: "/icons/tech/tailwind.svg" },

  // Databases
  sql: { id: "sql", label: "SQL", iconPath: "/icons/tech/sql.svg" },
  postgres: { id: "postgres", label: "PostgreSQL", iconPath: "/icons/tech/postgres.svg" },
  postgresql: { id: "postgres", label: "PostgreSQL", iconPath: "/icons/tech/postgres.svg" },
  mysql: { id: "mysql", label: "MySQL", iconPath: "/icons/tech/mysql.svg" },
  mongodb: { id: "mongodb", label: "MongoDB", iconPath: "/icons/tech/mongodb.svg" },
  redis: { id: "redis", label: "Redis", iconPath: "/icons/tech/redis.svg" },
  elasticsearch: { id: "elasticsearch", label: "Elasticsearch", iconPath: "/icons/tech/elasticsearch.svg" },

  // Cloud & Infrastructure
  aws: { id: "aws", label: "AWS", iconPath: "/icons/tech/aws.svg" },
  gcp: { id: "gcp", label: "Google Cloud", iconPath: "/icons/tech/gcp.svg" },
  azure: { id: "azure", label: "Azure", iconPath: "/icons/tech/azure.svg" },
  docker: { id: "docker", label: "Docker", iconPath: "/icons/tech/docker.svg" },
  kubernetes: { id: "kubernetes", label: "Kubernetes", iconPath: "/icons/tech/kubernetes.svg" },

  // Data Warehouses & Big Data
  snowflake: { id: "snowflake", label: "Snowflake", iconPath: "/icons/tech/snowflake.svg" },
  databricks: { id: "databricks", label: "Databricks", iconPath: "/icons/tech/databricks.svg" },
  bigquery: { id: "bigquery", label: "BigQuery", iconPath: "/icons/tech/bigquery.svg" },
  redshift: { id: "redshift", label: "Amazon Redshift", iconPath: "/icons/tech/redshift.svg" },
  kafka: { id: "kafka", label: "Apache Kafka", iconPath: "/icons/tech/kafka.svg" },
  spark: { id: "spark", label: "Apache Spark", iconPath: "/icons/tech/spark.svg" },
  airflow: { id: "airflow", label: "Apache Airflow", iconPath: "/icons/tech/airflow.svg" },

  // Data Integration & ETL
  "aws-glue": { id: "aws-glue", label: "AWS Glue", iconPath: "/icons/tech/aws-glue.svg" },
  "aws-lambda": { id: "aws-lambda", label: "AWS Lambda", iconPath: "/icons/tech/aws-lambda.svg" },
  "azure-data-factory": { id: "azure-data-factory", label: "Azure Data Factory", iconPath: "/icons/tech/azure-data-factory.svg" },
  fivetran: { id: "fivetran", label: "Fivetran", iconPath: "/icons/tech/fivetran.svg" },
  airbyte: { id: "airbyte", label: "Airbyte", iconPath: "/icons/tech/airbyte.svg" },
  dbt: { id: "dbt", label: "dbt", iconPath: "/icons/tech/dbt.svg" },

  // BI & Analytics
  tableau: { id: "tableau", label: "Tableau", iconPath: "/icons/tech/tableau.svg" },
  powerbi: { id: "powerbi", label: "Power BI", iconPath: "/icons/tech/powerbi.svg" },
  looker: { id: "looker", label: "Looker", iconPath: "/icons/tech/looker.svg" },

  // ML & Data Science
  tensorflow: { id: "tensorflow", label: "TensorFlow", iconPath: "/icons/tech/tensorflow.svg" },
  pytorch: { id: "pytorch", label: "PyTorch", iconPath: "/icons/tech/pytorch.svg" },
  "scikit-learn": { id: "scikit-learn", label: "scikit-learn", iconPath: "/icons/tech/scikit-learn.svg" },
  pandas: { id: "pandas", label: "pandas", iconPath: "/icons/tech/pandas.svg" },
  jupyter: { id: "jupyter", label: "Jupyter", iconPath: "/icons/tech/jupyter.svg" },
  mlflow: { id: "mlflow", label: "MLflow", iconPath: "/icons/tech/mlflow.svg" },

  // Tools
  git: { id: "git", label: "Git", iconPath: "/icons/tech/git.svg" },
  github: { id: "github", label: "GitHub", iconPath: "/icons/tech/github.svg" },
  gitlab: { id: "gitlab", label: "GitLab", iconPath: "/icons/tech/gitlab.svg" },
  figma: { id: "figma", label: "Figma", iconPath: "/icons/tech/figma.svg" },

  // Generic Categories (for rule-based fallback)
  "ai-ml": { id: "ai-ml", label: "AI/ML", iconPath: "/icons/tech/ai-ml.svg" },
  "machine-learning": { id: "machine-learning", label: "Machine Learning", iconPath: "/icons/tech/machine-learning.svg" },
  crm: { id: "crm", label: "CRM", iconPath: "/icons/tech/crm.svg" },
  analytics: { id: "analytics", label: "Analytics", iconPath: "/icons/tech/analytics.svg" },
  testing: { id: "testing", label: "Testing", iconPath: "/icons/tech/testing.svg" },
  devops: { id: "devops", label: "DevOps", iconPath: "/icons/tech/devops.svg" },
  design: { id: "design", label: "Design", iconPath: "/icons/tech/design.svg" },
  ats: { id: "ats", label: "ATS", iconPath: "/icons/tech/ats.svg" },
  infrastructure: { id: "infrastructure", label: "Infrastructure", iconPath: "/icons/tech/infrastructure.svg" },

  // DevOps & IaC
  terraform: { id: "terraform", label: "Terraform", category: "DevOps & IaC", iconPath: "/icons/tech/terraform.svg" },
  ansible: { id: "ansible", label: "Ansible", category: "DevOps & IaC", iconPath: "/icons/tech/ansible.svg" },
  jenkins: { id: "jenkins", label: "Jenkins", category: "DevOps & CI/CD", iconPath: "/icons/tech/jenkins.svg" },
  "azure-devops": { id: "azure-devops", label: "Azure DevOps", category: "DevOps & CI/CD", iconPath: "/icons/tech/azure-devops.svg" },
  "gitlab-ci": { id: "gitlab-ci", label: "GitLab CI", category: "DevOps & CI/CD", iconPath: "/icons/tech/gitlab-ci.svg" },
  circleci: { id: "circleci", label: "CircleCI", category: "DevOps & CI/CD", iconPath: "/icons/tech/circleci.svg" },
  "api-gateway": { id: "api-gateway", label: "API Gateway", category: "DevOps & IaC", iconPath: "/icons/tech/api-gateway.svg" },
  eks: { id: "eks", label: "Amazon EKS", category: "DevOps & IaC", iconPath: "/icons/tech/eks.svg" },

  // CRM & Sales
  salesforce: { id: "salesforce", label: "Salesforce", category: "CRM & Sales", iconPath: "/icons/tech/salesforce.svg" },
  hubspot: { id: "hubspot", label: "HubSpot", category: "CRM & Sales", iconPath: "/icons/tech/hubspot.svg" },
  marketo: { id: "marketo", label: "Marketo", category: "CRM & Sales", iconPath: "/icons/tech/marketo.svg" },
  zoominfo: { id: "zoominfo", label: "ZoomInfo", category: "CRM & Sales", iconPath: "/icons/tech/zoominfo.svg" },
  "customer-io": { id: "customer-io", label: "Customer.io", category: "CRM & Sales", iconPath: "/icons/tech/customer-io.svg" },

  // Support & CX
  zendesk: { id: "zendesk", label: "Zendesk", category: "Support & CX", iconPath: "/icons/tech/zendesk.svg" },

  // Testing & QA
  playwright: { id: "playwright", label: "Playwright", category: "Testing & QA", iconPath: "/icons/tech/playwright.svg" },
  selenium: { id: "selenium", label: "Selenium", category: "Testing & QA", iconPath: "/icons/tech/selenium.svg" },
  cypress: { id: "cypress", label: "Cypress", category: "Testing & QA", iconPath: "/icons/tech/cypress.svg" },
  jest: { id: "jest", label: "Jest", category: "Testing & QA", iconPath: "/icons/tech/jest.svg" },
  testrail: { id: "testrail", label: "TestRail", category: "Testing & QA", iconPath: "/icons/tech/testrail.svg" },

  // Analytics & Product Analytics
  "google-analytics": { id: "google-analytics", label: "Google Analytics", category: "Analytics & Product Analytics", iconPath: "/icons/tech/google-analytics.svg" },
  amplitude: { id: "amplitude", label: "Amplitude", category: "Analytics & Product Analytics", iconPath: "/icons/tech/amplitude.svg" },
  metabase: { id: "metabase", label: "Metabase", category: "Analytics & Product Analytics", iconPath: "/icons/tech/metabase.svg" },
  mixpanel: { id: "mixpanel", label: "Mixpanel", category: "Analytics & Product Analytics", iconPath: "/icons/tech/mixpanel.svg" },

  // Monitoring & Logging
  cloudwatch: { id: "cloudwatch", label: "Amazon CloudWatch", category: "Monitoring & Logging", iconPath: "/icons/tech/cloudwatch.svg" },
  splunk: { id: "splunk", label: "Splunk", category: "Monitoring & Logging", iconPath: "/icons/tech/splunk.svg" },
  loki: { id: "loki", label: "Loki", category: "Monitoring & Logging", iconPath: "/icons/tech/loki.svg" },
  kibana: { id: "kibana", label: "Kibana", category: "Monitoring & Logging", iconPath: "/icons/tech/kibana.svg" },

  // Databases & Storage
  "sql-server": { id: "sql-server", label: "SQL Server", category: "Databases & Storage", iconPath: "/icons/tech/sql-server.svg" },
  dynamodb: { id: "dynamodb", label: "Amazon DynamoDB", category: "Databases & Storage", iconPath: "/icons/tech/dynamodb.svg" },
  s3: { id: "s3", label: "Amazon S3", category: "Databases & Storage", iconPath: "/icons/tech/s3.svg" },

  // AI & LLM
  ai: { id: "ai", label: "AI", category: "AI & LLM", iconPath: "/icons/tech/ai.svg" },
  llm: { id: "llm", label: "LLM", category: "AI & LLM", iconPath: "/icons/tech/llm.svg" },

  // ATS
  ashby: { id: "ashby", label: "Ashby", category: "ATS", iconPath: "/icons/tech/ashby.svg" },
  greenhouse: { id: "greenhouse", label: "Greenhouse", category: "ATS", iconPath: "/icons/tech/greenhouse.svg" },

  // Design & Creative
  "adobe-creative-suite": { id: "adobe-creative-suite", label: "Adobe Creative Suite", category: "Design & Creative", iconPath: "/icons/tech/adobe-creative-suite.svg" },
  photoshop: { id: "photoshop", label: "Photoshop", category: "Design & Creative", iconPath: "/icons/tech/photoshop.svg" },
  "adobe-photoshop": { id: "adobe-photoshop", label: "Adobe Photoshop", category: "Design & Creative", iconPath: "/icons/tech/adobe-photoshop.svg" },
  sketch: { id: "sketch", label: "Sketch", category: "Design & Creative", iconPath: "/icons/tech/sketch.svg" },

  // Backend & Frameworks
  "spring-boot": { id: "spring-boot", label: "Spring Boot", category: "Backend & Frameworks", iconPath: "/icons/tech/spring-boot.svg" },
  "asp-net-core": { id: "asp-net-core", label: "ASP.NET Core", category: "Backend & Frameworks", iconPath: "/icons/tech/asp-net-core.svg" },
  express: { id: "express", label: "Express", category: "Backend & Frameworks", iconPath: "/icons/tech/express.svg" },
  laravel: { id: "laravel", label: "Laravel", category: "Backend & Frameworks", iconPath: "/icons/tech/laravel.svg" },
  electron: { id: "electron", label: "Electron", category: "Backend & Frameworks", iconPath: "/icons/tech/electron.svg" },
  solidity: { id: "solidity", label: "Solidity", category: "Backend & Frameworks", iconPath: "/icons/tech/solidity.svg" },
  dagster: { id: "dagster", label: "Dagster", category: "Backend & Frameworks", iconPath: "/icons/tech/dagster.svg" },

  // Productivity & Collaboration
  "g-suite": { id: "g-suite", label: "G Suite", category: "Productivity & Collaboration", iconPath: "/icons/tech/g-suite.svg" },
  gsuite: { id: "gsuite", label: "GSuite", category: "Productivity & Collaboration", iconPath: "/icons/tech/gsuite.svg" },
  "google-drive": { id: "google-drive", label: "Google Drive", category: "Productivity & Collaboration", iconPath: "/icons/tech/google-drive.svg" },
  docusign: { id: "docusign", label: "DocuSign", category: "Productivity & Collaboration", iconPath: "/icons/tech/docusign.svg" },
};

/**
 * Alias map: alternative names -> canonical key
 * This handles variations in how tech names appear in data
 */
export const TECH_ICON_ALIASES: Record<string, string> = {
  // JavaScript variations
  js: "javascript",

  // Node.js variations
  node: "nodejs",
  "node-js": "nodejs",

  // Next.js variations
  next: "nextjs",
  "next-js": "nextjs",

  // React variations
  "react-js": "react",
  reactjs: "react",

  // Vue variations
  "vue-js": "vue",
  vuejs: "vue",

  // Tailwind variations
  tailwindcss: "tailwind",
  "tailwind-css": "tailwind",

  // Database variations
  mongo: "mongodb",
  pg: "postgres",

  // Cloud variations
  "google-cloud": "gcp",
  "google-cloud-platform": "gcp",
  gcloud: "gcp",
  "amazon-web-services": "aws",
  "microsoft-azure": "azure",

  // Kubernetes variations
  k8s: "kubernetes",

  // Kafka variations
  "apache-kafka": "kafka",

  // Spark variations
  "apache-spark": "spark",

  // Airflow variations
  "apache-airflow": "airflow",

  // AWS services
  glue: "aws-glue",
  lambda: "aws-lambda",

  // Azure services
  adf: "azure-data-factory",

  // BI Tools
  "power-bi": "powerbi",

  // ML variations
  sklearn: "scikit-learn",
  scikitlearn: "scikit-learn",

  // Data tools
  "dbt-cloud": "dbt",
  dbtcloud: "dbt",

  // Go variations
  golang: "go",

  // G Suite / Google Workspace family → g-suite (canonical)
  // Note: 'gsuite' exists in registry but we alias it to 'g-suite' for consistency
  gsuite: "g-suite",
  "google-suite": "g-suite",
  "g suite": "g-suite",
  "google-apps": "g-suite",
  "google-workspace": "g-suite",

  // Adobe family
  // Note: 'photoshop' exists in registry but we alias it to 'adobe-photoshop' for consistency
  photoshop: "adobe-photoshop",
  ps: "adobe-photoshop",
  "adobe-illustrator": "adobe-creative-suite",
  illustrator: "adobe-creative-suite",
  "adobe-indesign": "adobe-creative-suite",
  indesign: "adobe-creative-suite",
  "adobe-premiere": "adobe-creative-suite",
  premiere: "adobe-creative-suite",
  "adobe-premiere-pro": "adobe-creative-suite",
  "adobe-cc": "adobe-creative-suite",
  "adobe-creative-cloud": "adobe-creative-suite",

  // AI / LLM / GenAI
  "artificial-intelligence": "ai",
  "generative-ai": "ai",
  genai: "ai",
  "language-model": "llm",
  "large-language-model": "llm",
  llms: "llm",

  // BigQuery variations
  "google-bigquery": "bigquery",
  "gcp-bigquery": "bigquery",

  // .NET family → asp-net-core (closest match in registry)
  net: "asp-net-core",
  dotnet: "asp-net-core",
  "net-6": "asp-net-core",
  "net-6-plus": "asp-net-core",
  "net-core": "asp-net-core",
  "net-framework": "asp-net-core",
  "asp-net": "asp-net-core",
};

/**
 * Rule-based icon matching interface
 * Used to match tech names to generic category icons
 */
interface TechIconRule {
  /** Target icon ID in TECH_ICON_REGISTRY */
  targetId: string;
  /** Match function that checks if this rule applies */
  match: (normalizedId: string, rawLabel: string) => boolean;
}

/**
 * Rule-based icon matching for generic categories
 * This allows us to provide category-based fallback icons without creating
 * individual SVG files for every variation.
 *
 * Rules are checked in order, first match wins.
 */
const TECH_ICON_RULES: TechIconRule[] = [
  // AWS Services → aws icon
  {
    targetId: "aws",
    match: (id, raw) => {
      return (
        id.startsWith("aws-") ||
        id.startsWith("amazon-") ||
        raw.toLowerCase().includes("amazon ") ||
        ["dynamodb", "s3", "ec2", "rds", "sqs", "sns", "cloudfront", "cloudwatch"].includes(id)
      );
    },
  },

  // Azure Services → azure icon
  {
    targetId: "azure",
    match: (id, raw) => {
      return (
        id.startsWith("azure-") ||
        id.startsWith("microsoft-azure") ||
        raw.toLowerCase().includes("azure ")
      );
    },
  },

  // GCP Services → gcp icon
  {
    targetId: "gcp",
    match: (id, raw) => {
      return (
        id.startsWith("gcp-") ||
        id.startsWith("google-cloud") ||
        raw.toLowerCase().includes("google cloud")
      );
    },
  },

  // Machine Learning / AI Tools → machine-learning icon
  {
    targetId: "machine-learning",
    match: (id, raw) => {
      const lower = raw.toLowerCase();
      return (
        id.includes("machine-learning") ||
        id.includes("deep-learning") ||
        id.includes("neural-network") ||
        id === "ml" ||
        lower.includes("machine learning") ||
        lower.includes("deep learning") ||
        ["huggingface", "llm", "transformers", "bert", "gpt"].includes(id)
      );
    },
  },

  // AI/ML Generic → ai-ml icon
  {
    targetId: "ai-ml",
    match: (id, raw) => {
      const lower = raw.toLowerCase();
      return (
        id.includes("ai-") ||
        id.includes("generative-ai") ||
        id.includes("agentic-ai") ||
        lower.includes("ai/ml") ||
        lower.includes("artificial intelligence") ||
        lower.match(/\bai\b/) !== null ||
        ["llm", "nlp", "cv", "computer-vision"].includes(id)
      );
    },
  },

  // CRM Systems → crm icon
  {
    targetId: "crm",
    match: (id, raw) => {
      const lower = raw.toLowerCase();
      return (
        id.includes("crm") ||
        lower.includes("crm") ||
        ["salesforce", "hubspot", "zoho", "pipedrive", "zendesk"].includes(id)
      );
    },
  },

  // Analytics & BI → analytics icon
  {
    targetId: "analytics",
    match: (id, raw) => {
      const lower = raw.toLowerCase();
      return (
        id.includes("analytics") ||
        id.includes("bi-") ||
        lower.includes("analytics") ||
        lower.includes("business intelligence") ||
        ["metabase", "superset", "redash", "amplitude", "mixpanel", "segment"].includes(id)
      );
    },
  },

  // Testing Tools → testing icon
  {
    targetId: "testing",
    match: (id, raw) => {
      const lower = raw.toLowerCase();
      return (
        id.includes("test") ||
        lower.includes("testing") ||
        lower.includes("test automation") ||
        ["selenium", "cypress", "jest", "mocha", "junit", "testng", "playwright", "puppeteer"].includes(id)
      );
    },
  },

  // DevOps Tools → devops icon
  {
    targetId: "devops",
    match: (id, raw) => {
      const lower = raw.toLowerCase();
      return (
        id.includes("devops") ||
        lower.includes("devops") ||
        ["terraform", "ansible", "chef", "puppet", "jenkins", "circleci", "travis", "gitlab-ci"].includes(id)
      );
    },
  },

  // Design Tools → design icon
  {
    targetId: "design",
    match: (id, raw) => {
      return (
        ["photoshop", "illustrator", "indesign", "sketch", "invision", "zeplin", "abstract", "framer"].includes(id) ||
        id.startsWith("adobe-")
      );
    },
  },

  // ATS (Applicant Tracking System) → ats icon
  {
    targetId: "ats",
    match: (id, raw) => {
      const lower = raw.toLowerCase();
      return (
        id.includes("applicant-tracking") ||
        lower.includes("applicant tracking") ||
        ["greenhouse", "lever", "workable", "ashby", "recruitee", "bamboohr"].includes(id)
      );
    },
  },

  // Infrastructure / Server Management → infrastructure icon
  {
    targetId: "infrastructure",
    match: (id, raw) => {
      const lower = raw.toLowerCase();
      return (
        id.includes("infrastructure") ||
        id.includes("server") ||
        lower.includes("infrastructure") ||
        ["vagrant", "packer", "consul", "vault", "nomad"].includes(id)
      );
    },
  },
];

/**
 * Resolve tech icon metadata from raw tech name string.
 * Returns metadata with normalized id, or creates fallback metadata.
 *
 * Process:
 * 1. Normalize: lowercase, trim
 * 2. Sanitize: replace punctuation/spaces with hyphens
 * 3. Check rule-based matching
 * 4. Check alias map
 * 5. Lookup in registry
 * 6. Return fallback with normalized id if not found
 *
 * @param raw - Raw tech name from database (e.g., "Next.js", "AWS Glue", "scikit-learn")
 * @returns Icon metadata with id (never null)
 */
export function resolveTechIcon(raw: string | null | undefined): TechIconMeta {
  // Fallback for empty input
  if (!raw) {
    return { id: "unknown", label: "Unknown", iconPath: "" };
  }

  // Step 1: Normalize to lowercase and trim
  let key = raw.trim().toLowerCase();

  if (!key) {
    return { id: "unknown", label: raw, iconPath: "" };
  }

  // Step 2: Sanitize - replace all non-alphanumeric characters with hyphens
  // This handles: "Next.js" -> "next-js", "AWS Glue" -> "aws-glue", "scikit-learn" -> "scikit-learn"
  key = key.replace(/[^a-z0-9]+/g, "-");

  // Remove leading/trailing hyphens
  key = key.replace(/^-+|-+$/g, "");

  // Step 3: Check rule-based matching FIRST
  for (const rule of TECH_ICON_RULES) {
    if (rule.match(key, raw)) {
      const target = TECH_ICON_REGISTRY[rule.targetId];
      if (target) {
        return target;
      }
    }
  }

  // Step 4: Check alias map
  const normalized = TECH_ICON_ALIASES[key] ?? key;

  // Step 5: Lookup in registry
  const found = TECH_ICON_REGISTRY[normalized];
  if (found) {
    return found;
  }

  // Step 6: Return fallback with normalized id
  return {
    id: normalized,
    label: raw.trim(),
    iconPath: "",
  };
}
