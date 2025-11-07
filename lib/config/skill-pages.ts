export type SkillPageKind = "category" | "skill";

export type SkillPageConfig = {
  /** slug used in the URL: /remote-jobs/[slug] */
  slug: string;
  /** Text label shown in the footer */
  label: string;
  /** "category" (Browse) vs "skill" (Browse by skills) */
  kind: SkillPageKind;
  /** SEO title for <title> and h1 */
  title: string;
  /** Meta description */
  description: string;
  /** Short intro paragraph rendered at top of the page */
  intro: string;
  /**
   * Filter config so we can reuse the same fetch logic
   * - type "q" = generic text search like the current ?q=...
   * - type "skill" = filter by skill name like current ?skill=...
   */
  filter:
    | { type: "q"; value: string }
    | { type: "skill"; value: string };
};

export const SKILL_PAGES: SkillPageConfig[] = [
  // === BROWSE (categories) ===
  {
    slug: "developer",
    label: "Remote Developer Jobs",
    kind: "category",
    title: "Remote Developer Jobs",
    description:
      "Curated remote developer jobs from global companies hiring worldwide.",
    intro:
      "Browse hand-picked remote developer jobs from product-led and remote-first companies. No location-bound roles, only real remote opportunities.",
    filter: { type: "q", value: "developer" },
  },
  {
    slug: "design-creative",
    label: "Design & Creative Jobs",
    kind: "category",
    title: "Remote Design & Creative Jobs",
    description:
      "Remote product design, UI/UX, and creative roles you can do from anywhere.",
    intro:
      "From UI/UX to brand and product design, these remote roles let you ship beautiful work without commuting to an office.",
    filter: { type: "q", value: "designer" },
  },
  {
    slug: "customer-support",
    label: "Customer Support Jobs",
    kind: "category",
    title: "Remote Customer Support Jobs",
    description:
      "Remote customer support and success roles across SaaS and online businesses.",
    intro:
      "Help customers from anywhere in the world. These remote customer support and success roles are ideal for people who love solving problems and talking to users.",
    filter: { type: "q", value: "customer support" },
  },
  {
    slug: "product-manager",
    label: "Product Manager Jobs",
    kind: "category",
    title: "Remote Product Manager Jobs",
    description:
      "Remote product management roles where you can shape products from anywhere.",
    intro:
      "Lead product strategy and execution without being tied to an office. These remote product manager roles let you work with distributed teams and ship products that matter.",
    filter: { type: "q", value: "product manager" },
  },
  {
    slug: "marketing",
    label: "Marketing Jobs",
    kind: "category",
    title: "Remote Marketing Jobs",
    description:
      "Remote marketing roles across growth, content, SEO, and digital marketing.",
    intro:
      "Build brands and grow products from anywhere. These remote marketing roles cover everything from content and SEO to growth and performance marketing.",
    filter: { type: "q", value: "marketing" },
  },
  {
    slug: "sales",
    label: "Sales Jobs",
    kind: "category",
    title: "Remote Sales Jobs",
    description:
      "Remote sales roles where you can close deals from anywhere in the world.",
    intro:
      "Sell products and build relationships without the commute. These remote sales roles are perfect for people who thrive on building connections and driving revenue.",
    filter: { type: "q", value: "sales" },
  },
  {
    slug: "data-analytics",
    label: "Data & Analytics Jobs",
    kind: "category",
    title: "Remote Data & Analytics Jobs",
    description:
      "Remote data science, analytics, and business intelligence roles.",
    intro:
      "Turn data into insights from anywhere. These remote data and analytics roles let you work with modern tools and help companies make data-driven decisions.",
    filter: { type: "q", value: "data" },
  },
  {
    slug: "devops-infrastructure",
    label: "DevOps & Infrastructure Jobs",
    kind: "category",
    title: "Remote DevOps & Infrastructure Jobs",
    description:
      "Remote DevOps, infrastructure, and platform engineering roles.",
    intro:
      "Build and scale infrastructure from anywhere. These remote DevOps and infrastructure roles let you work with cloud platforms, containers, and modern deployment pipelines.",
    filter: { type: "q", value: "devops" },
  },
  {
    slug: "finance-accounting",
    label: "Finance & Accounting Jobs",
    kind: "category",
    title: "Remote Finance & Accounting Jobs",
    description:
      "Remote finance, accounting, and financial analysis roles.",
    intro:
      "Manage finances and analyze numbers from anywhere. These remote finance and accounting roles are perfect for detail-oriented professionals who want location flexibility.",
    filter: { type: "q", value: "finance" },
  },
  {
    slug: "hr-recruiting",
    label: "HR & Recruiting Jobs",
    kind: "category",
    title: "Remote HR & Recruiting Jobs",
    description:
      "Remote human resources and talent acquisition roles.",
    intro:
      "Help companies build great teams from anywhere. These remote HR and recruiting roles let you connect talent with opportunities without being bound to a single location.",
    filter: { type: "q", value: "recruiter" },
  },
  {
    slug: "content-copywriting",
    label: "Content & Copywriting Jobs",
    kind: "category",
    title: "Remote Content & Copywriting Jobs",
    description:
      "Remote content writing, copywriting, and content strategy roles.",
    intro:
      "Write and create content from anywhere. These remote content and copywriting roles let you craft words that connect with audiences, whether you're working on blogs, marketing copy, or product content.",
    filter: { type: "q", value: "copywriter" },
  },
  {
    slug: "executive-assistant",
    label: "Executive & Virtual Assistant",
    kind: "category",
    title: "Remote Executive & Virtual Assistant Jobs",
    description:
      "Remote executive assistant and virtual assistant roles.",
    intro:
      "Support executives and teams from anywhere. These remote assistant roles are perfect for organized professionals who excel at managing schedules, communications, and administrative tasks.",
    filter: { type: "q", value: "assistant" },
  },
  {
    slug: "operations-admin",
    label: "Operations & Admin Jobs",
    kind: "category",
    title: "Remote Operations & Admin Jobs",
    description:
      "Remote operations, administration, and business operations roles.",
    intro:
      "Keep businesses running smoothly from anywhere. These remote operations and admin roles let you handle everything from process improvement to day-to-day administrative tasks.",
    filter: { type: "q", value: "operations" },
  },

  // === BROWSE BY SKILLS (tech skills) ===
  {
    slug: "javascript",
    label: "JavaScript",
    kind: "skill",
    title: "Remote JavaScript Jobs",
    description:
      "JavaScript and TypeScript-focused remote roles across frontend and fullstack teams.",
    intro:
      "Work with modern JavaScript stacks from anywhere. These roles often use React, Next.js, Node.js, and TypeScript.",
    filter: { type: "skill", value: "javascript" },
  },
  {
    slug: "typescript",
    label: "TypeScript",
    kind: "skill",
    title: "Remote TypeScript Jobs",
    description:
      "Remote roles where TypeScript is a first-class citizen in the codebase.",
    intro:
      "Type-safe codebases, modern tooling, and async-friendly teams. Browse remote jobs where TypeScript is in heavy use.",
    filter: { type: "skill", value: "typescript" },
  },
  {
    slug: "react",
    label: "React",
    kind: "skill",
    title: "Remote React Jobs",
    description:
      "Remote frontend and fullstack roles focused on React and modern SPA/SSR stacks.",
    intro:
      "If you love building interfaces with React and shipping frontend experiences, these remote roles are for you.",
    filter: { type: "skill", value: "react" },
  },
  {
    slug: "nodejs",
    label: "Node.js",
    kind: "skill",
    title: "Remote Node.js Jobs",
    description:
      "Remote backend and fullstack roles using Node.js and modern JavaScript runtimes.",
    intro:
      "Build scalable backends and APIs with Node.js from anywhere. These remote roles often work with Express, Fastify, or modern frameworks.",
    filter: { type: "skill", value: "node.js" },
  },
  {
    slug: "nextjs",
    label: "Next.js",
    kind: "skill",
    title: "Remote Next.js Jobs",
    description:
      "Remote fullstack roles building with Next.js and React Server Components.",
    intro:
      "Work with the modern React framework from anywhere. These remote Next.js roles combine frontend and backend in one powerful stack.",
    filter: { type: "skill", value: "next.js" },
  },
  {
    slug: "python",
    label: "Python",
    kind: "skill",
    title: "Remote Python Jobs",
    description:
      "Remote Python roles across web development, data science, and automation.",
    intro:
      "Write Python code from anywhere. These remote roles span Django, Flask, FastAPI, data science, and automation work.",
    filter: { type: "skill", value: "python" },
  },
  {
    slug: "sql",
    label: "SQL",
    kind: "skill",
    title: "Remote SQL Jobs",
    description:
      "Remote roles where SQL and database expertise is essential.",
    intro:
      "Work with databases and write queries from anywhere. These remote SQL roles often involve data analysis, backend development, or database administration.",
    filter: { type: "skill", value: "sql" },
  },
  {
    slug: "postgresql",
    label: "PostgreSQL",
    kind: "skill",
    title: "Remote PostgreSQL Jobs",
    description:
      "Remote roles working with PostgreSQL databases and modern data stacks.",
    intro:
      "Build with PostgreSQL from anywhere. These remote roles often involve backend development, data engineering, or database administration.",
    filter: { type: "skill", value: "postgresql" },
  },
  {
    slug: "mongodb",
    label: "MongoDB",
    kind: "skill",
    title: "Remote MongoDB Jobs",
    description:
      "Remote roles using MongoDB and NoSQL database technologies.",
    intro:
      "Work with MongoDB and document databases from anywhere. These remote roles often involve fullstack development or backend engineering.",
    filter: { type: "skill", value: "mongodb" },
  },
  {
    slug: "aws",
    label: "AWS",
    kind: "skill",
    title: "Remote AWS Jobs",
    description:
      "Remote roles building and deploying on Amazon Web Services.",
    intro:
      "Work with AWS cloud infrastructure from anywhere. These remote roles involve everything from DevOps to backend engineering on AWS.",
    filter: { type: "skill", value: "aws" },
  },
  {
    slug: "docker",
    label: "Docker",
    kind: "skill",
    title: "Remote Docker Jobs",
    description:
      "Remote roles using Docker and containerization technologies.",
    intro:
      "Build and deploy containerized applications from anywhere. These remote Docker roles often involve DevOps, backend engineering, or platform work.",
    filter: { type: "skill", value: "docker" },
  },
  {
    slug: "kubernetes",
    label: "Kubernetes",
    kind: "skill",
    title: "Remote Kubernetes Jobs",
    description:
      "Remote roles orchestrating containers with Kubernetes.",
    intro:
      "Manage container orchestration from anywhere. These remote Kubernetes roles are perfect for DevOps and platform engineers.",
    filter: { type: "skill", value: "kubernetes" },
  },
  {
    slug: "figma",
    label: "Figma",
    kind: "skill",
    title: "Remote Figma Jobs",
    description:
      "Remote design roles using Figma for UI/UX and product design.",
    intro:
      "Design interfaces and products with Figma from anywhere. These remote roles are perfect for UI/UX designers and product designers.",
    filter: { type: "skill", value: "figma" },
  },
  {
    slug: "seo",
    label: "SEO",
    kind: "skill",
    title: "Remote SEO Jobs",
    description:
      "Remote SEO and search engine optimization roles.",
    intro:
      "Help companies rank higher in search results from anywhere. These remote SEO roles involve keyword research, content optimization, and technical SEO.",
    filter: { type: "skill", value: "seo" },
  },
  {
    slug: "git",
    label: "Git",
    kind: "skill",
    title: "Remote Git Jobs",
    description:
      "Remote development roles where Git and version control are essential.",
    intro:
      "Work with Git and modern version control workflows from anywhere. These remote roles span all development disciplines.",
    filter: { type: "skill", value: "git" },
  },
  {
    slug: "html",
    label: "HTML",
    kind: "skill",
    title: "Remote HTML Jobs",
    description:
      "Remote frontend and web development roles using HTML.",
    intro:
      "Build web pages and interfaces with HTML from anywhere. These remote roles often involve frontend development or web design.",
    filter: { type: "skill", value: "html" },
  },
  {
    slug: "css",
    label: "CSS",
    kind: "skill",
    title: "Remote CSS Jobs",
    description:
      "Remote frontend roles focused on CSS and styling.",
    intro:
      "Style websites and applications with CSS from anywhere. These remote roles often involve frontend development, UI design, or web design.",
    filter: { type: "skill", value: "css" },
  },
  {
    slug: "php",
    label: "PHP",
    kind: "skill",
    title: "Remote PHP Jobs",
    description:
      "Remote backend roles using PHP and modern PHP frameworks.",
    intro:
      "Build web applications with PHP from anywhere. These remote roles often involve Laravel, Symfony, or WordPress development.",
    filter: { type: "skill", value: "php" },
  },
  {
    slug: "ruby",
    label: "Ruby",
    kind: "skill",
    title: "Remote Ruby Jobs",
    description:
      "Remote roles using Ruby and Ruby on Rails.",
    intro:
      "Build web applications with Ruby from anywhere. These remote roles often involve Ruby on Rails development and modern Ruby practices.",
    filter: { type: "skill", value: "ruby" },
  },
  {
    slug: "go",
    label: "Go",
    kind: "skill",
    title: "Remote Go Jobs",
    description:
      "Remote backend roles using Go (Golang) for high-performance systems.",
    intro:
      "Build fast and efficient backends with Go from anywhere. These remote roles often involve microservices, APIs, or infrastructure development.",
    filter: { type: "skill", value: "go" },
  },
];

/**
 * Get a skill page config by slug
 */
export function getSkillPageBySlug(slug: string): SkillPageConfig | undefined {
  return SKILL_PAGES.find((page) => page.slug === slug);
}

/**
 * Get all slugs for static generation
 */
export function getAllSkillPageSlugs(): string[] {
  return SKILL_PAGES.map((page) => page.slug);
}

