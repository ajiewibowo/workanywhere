/**
 * Landing Definitions (Phase 3A - Sandbox)
 * 
 * Static array of landing page definitions for Phase 3A.
 * In later phases, this can be generated dynamically or loaded from a database.
 */

import type { LandingDefinition } from "./types";

/**
 * Small set of example landing definitions for Phase 3A sandbox
 * Quality over quantity - these serve as the foundation for the skeleton
 */
export const LANDING_DEFINITIONS: LandingDefinition[] = [
  {
    slug: "react-developer",
    type: "role",
    title: "Remote React Developer Jobs",
    description:
      "Discover remote React Developer roles at product-focused companies. Work on modern web applications using React, TypeScript, and advanced UI patterns.",
    keywords: [
      "remote react developer",
      "react developer jobs",
      "react engineer remote",
      "react js developer",
      "reactjs developer remote",
      "react typescript remote"
    ],
    filters: {
      roles: ["react developer", "frontend developer", "software engineer"],
      skills: ["react", "javascript", "typescript", "jsx", "redux", "next.js", "html", "css"],
      levels: ["junior", "mid-level", "senior"],
      locations: ["remote", "worldwide"]
    },
    related: {
      pages: ["frontend-developer", "fullstack-developer"],
      roles: ["frontend developer", "fullstack developer", "javascript developer"]
    },
    ai: { mode: "safe" }
  },
  {
    slug: "frontend-developer",
    type: "role",
    title: "Remote Frontend Developer Jobs",
    description:
      "Explore remote Frontend Developer roles creating beautiful, user-friendly web interfaces across modern frameworks like React, Vue, and Angular.",
    keywords: [
      "remote frontend developer",
      "frontend developer jobs",
      "frontend engineer remote",
      "web developer remote",
      "frontend web developer"
    ],
    filters: {
      roles: ["frontend developer", "ui developer", "frontend engineer"],
      skills: ["javascript", "typescript", "html", "css", "sass", "responsive design", "webpack", "react", "vue", "angular"],
      levels: ["junior", "mid-level", "senior"],
      locations: ["remote", "worldwide"]
    },
    related: {
      pages: ["react-developer", "fullstack-developer"],
      roles: ["react developer", "fullstack developer", "ui developer"]
    },
    ai: { mode: "safe" }
  },
  {
    slug: "backend-developer",
    type: "role",
    title: "Remote Backend Developer Jobs",
    description:
      "Find remote Backend Developer roles working on APIs, distributed systems, microservices, and cloud-native backends.",
    keywords: [
      "remote backend developer",
      "backend developer jobs",
      "backend engineer remote",
      "api developer remote",
      "server-side developer"
    ],
    filters: {
      roles: ["backend developer", "backend engineer", "api developer"],
      skills: ["nodejs", "python", "golang", "java", "sql", "rest api", "graphql", "microservices", "database design"],
      levels: ["junior", "mid-level", "senior"],
      locations: ["remote", "worldwide"]
    },
    related: {
      pages: ["fullstack-developer", "nodejs-developer", "python-developer"],
      roles: ["fullstack developer", "software engineer", "api developer"]
    },
    ai: { mode: "safe" }
  },
  {
    slug: "fullstack-developer",
    type: "role",
    title: "Remote Fullstack Developer Jobs",
    description:
      "Browse remote Fullstack Developer positions building full end-to-end features across frontend and backend layers.",
    keywords: [
      "remote fullstack developer",
      "full stack developer jobs",
      "fullstack engineer remote",
      "full stack engineer remote",
      "end-to-end developer"
    ],
    filters: {
      roles: ["fullstack developer", "software engineer", "full stack developer"],
      skills: ["javascript", "typescript", "react", "nodejs", "sql", "postgresql", "rest api", "html", "css", "git", "testing"],
      levels: ["junior", "mid-level", "senior"],
      locations: ["remote", "worldwide"]
    },
    related: {
      pages: ["frontend-developer", "backend-developer", "react-developer"],
      roles: ["frontend developer", "backend developer", "react developer"]
    },
    ai: { mode: "safe" }
  },
  {
    slug: "nodejs-developer",
    type: "role",
    title: "Remote Node.js Developer Jobs",
    description:
      "Work on highly scalable backends and microservices using Node.js, TypeScript, and cloud environments.",
    keywords: [
      "remote node developer",
      "nodejs developer jobs",
      "node backend engineer",
      "node.js developer remote",
      "nodejs backend developer"
    ],
    filters: {
      roles: ["nodejs developer", "backend developer", "node developer"],
      skills: ["nodejs", "typescript", "javascript", "express", "nestjs", "mongodb", "redis", "microservices", "rest api"],
      levels: ["mid-level", "senior"],
      locations: ["remote", "worldwide"]
    },
    related: {
      pages: ["backend-developer", "fullstack-developer"],
      roles: ["backend developer", "fullstack developer", "javascript developer"]
    },
    ai: { mode: "safe" }
  },
  {
    slug: "python-developer",
    type: "role",
    title: "Remote Python Developer Jobs",
    description:
      "Explore remote Python Developer roles across SaaS, data engineering, automation, and backend development.",
    keywords: [
      "remote python developer",
      "python engineer remote",
      "python developer jobs",
      "python backend developer",
      "python programmer remote"
    ],
    filters: {
      roles: ["python developer", "backend developer", "python engineer"],
      skills: ["python", "django", "fastapi", "flask", "sql", "pytest", "rest api", "postgresql", "docker"],
      levels: ["junior", "mid-level", "senior"],
      locations: ["remote", "worldwide"]
    },
    related: {
      pages: ["backend-developer", "data-engineer"],
      roles: ["backend developer", "data engineer", "fullstack developer"]
    },
    ai: { mode: "safe" }
  },
  {
    slug: "golang-developer",
    type: "role",
    title: "Remote Golang Developer Jobs",
    description:
      "Discover remote Golang Developer positions working on distributed systems, cloud-native backends, and high-performance APIs.",
    keywords: [
      "remote golang developer",
      "go developer jobs",
      "golang engineer remote",
      "go programmer remote",
      "golang backend developer"
    ],
    filters: {
      roles: ["golang developer", "backend developer", "go developer"],
      skills: ["golang", "microservices", "sql", "distributed systems", "grpc", "postgresql", "docker", "kubernetes", "rest api"],
      levels: ["mid-level", "senior"],
      locations: ["remote", "worldwide"]
    },
    related: {
      pages: ["backend-developer", "devops-engineer", "site-reliability-engineer"],
      roles: ["backend developer", "sre engineer", "cloud engineer"]
    },
    ai: { mode: "safe" }
  },
  {
    slug: "java-developer",
    type: "role",
    title: "Remote Java Developer Jobs",
    description:
      "Remote Java Developer roles for Spring Boot, enterprise APIs, microservices, and scalable backend engineering.",
    keywords: [
      "remote java developer",
      "java engineer remote",
      "spring developer jobs"
    ],
    filters: {
      roles: ["java developer", "backend developer"],
      skills: ["java", "spring", "spring boot", "sql"],
      levels: ["mid-level", "senior"],
      locations: ["remote", "worldwide"]
    },
    related: {
      pages: ["backend-developer", "spring-developer"],
      roles: ["backend developer", "software engineer"]
    },
    ai: { mode: "safe" }
  },
  {
    slug: "mobile-developer",
    type: "role",
    title: "Remote Mobile Developer Jobs",
    description:
      "Remote roles building cross-platform or native apps for iOS and Android using Swift, Kotlin, React Native, or Flutter.",
    keywords: [
      "remote mobile developer",
      "mobile engineer remote",
      "mobile developer jobs",
      "mobile app developer remote",
      "cross-platform mobile developer"
    ],
    filters: {
      roles: ["mobile developer", "mobile engineer", "mobile app developer"],
      skills: ["swift", "kotlin", "react native", "flutter", "mobile architecture", "app performance", "ci/cd mobile"],
      levels: ["junior", "mid-level", "senior"],
      locations: ["remote", "worldwide"]
    },
    related: {
      pages: ["ios-developer", "android-developer", "react-native-developer"],
      roles: ["ios developer", "android developer", "react native developer"]
    },
    ai: { mode: "safe" }
  },
  {
    slug: "ios-developer",
    type: "role",
    title: "Remote iOS Developer Jobs",
    description:
      "Remote iOS Developer positions building high-quality native iOS apps using Swift and advanced Apple frameworks.",
    keywords: [
      "remote ios developer",
      "ios developer jobs",
      "swift developer remote",
      "ios app developer remote",
      "swift ios developer"
    ],
    filters: {
      roles: ["ios developer", "mobile developer", "ios engineer"],
      skills: ["swift", "ios", "xcode", "uikit", "swiftui", "core data", "alamofire", "mvvm", "combine", "app store connect"],
      levels: ["mid-level", "senior"],
      locations: ["remote", "worldwide"]
    },
    related: {
      pages: ["mobile-developer"],
      roles: ["mobile developer", "swift developer", "mobile engineer"]
    },
    ai: { mode: "safe" }
  },
  {
    slug: "android-developer",
    type: "role",
    title: "Remote Android Developer Jobs",
    description:
      "Remote Android Developer roles building native Android apps with Kotlin and modern Android tooling like Jetpack and Compose.",
    keywords: [
      "remote android developer",
      "android developer jobs",
      "kotlin android remote",
      "android app developer remote",
      "kotlin developer remote"
    ],
    filters: {
      roles: ["android developer", "mobile developer", "android engineer"],
      skills: ["kotlin", "android", "jetpack", "compose", "gradle", "room", "retrofit", "mvvm", "material design"],
      levels: ["mid-level", "senior"],
      locations: ["remote", "worldwide"]
    },
    related: {
      pages: ["mobile-developer", "react-native-developer"],
      roles: ["mobile developer", "kotlin developer", "mobile engineer"]
    },
    ai: { mode: "safe" }
  },
  {
    slug: "react-native-developer",
    type: "role",
    title: "Remote React Native Developer Jobs",
    description:
      "Find remote React Native Developer roles building cross-platform mobile apps from a single JavaScript or TypeScript codebase.",
    keywords: [
      "remote react native developer",
      "react native developer jobs",
      "react native engineer remote",
      "cross-platform mobile developer",
      "react native mobile developer"
    ],
    filters: {
      roles: ["react native developer", "mobile developer", "frontend developer"],
      skills: ["react native", "javascript", "typescript", "expo", "native modules", "mobile ui", "redux"],
      levels: ["junior", "mid-level", "senior"],
      locations: ["remote", "worldwide"]
    },
    related: {
      pages: ["mobile-developer", "react-developer", "android-developer", "ios-developer"],
      roles: ["mobile developer", "react developer", "frontend developer"]
    },
    ai: { mode: "safe" }
  },
  {
    slug: "devops-engineer",
    type: "role",
    title: "Remote DevOps Engineer Jobs",
    description:
      "Remote DevOps Engineer roles focused on CI/CD, observability, monitoring, and automating infrastructure for modern engineering teams.",
    keywords: [
      "remote devops engineer",
      "devops jobs remote",
      "cloud devops engineer",
      "devops engineer remote",
      "ci/cd engineer remote"
    ],
    filters: {
      roles: ["devops engineer", "platform engineer", "infrastructure engineer"],
      skills: ["ci/cd", "kubernetes", "docker", "terraform", "linux", "github actions", "ansible", "prometheus", "grafana", "aws"],
      levels: ["mid-level", "senior"],
      locations: ["remote", "worldwide"]
    },
    related: {
      pages: ["cloud-engineer", "site-reliability-engineer", "infrastructure-engineer"],
      roles: ["cloud engineer", "sre engineer", "platform engineer"]
    },
    ai: { mode: "safe" }
  },
  {
    slug: "cloud-engineer",
    type: "role",
    title: "Remote Cloud Engineer Jobs",
    description:
      "Discover remote Cloud Engineer roles managing infrastructure and platforms on AWS, GCP, Azure, and other cloud providers.",
    keywords: [
      "remote cloud engineer",
      "aws engineer remote",
      "cloud infrastructure jobs",
      "cloud engineer remote",
      "aws gcp azure engineer"
    ],
    filters: {
      roles: ["cloud engineer", "devops engineer", "platform engineer"],
      skills: ["aws", "gcp", "azure", "kubernetes", "terraform", "serverless", "lambda", "ecs", "cloudformation", "iam"],
      levels: ["mid-level", "senior"],
      locations: ["remote", "worldwide"]
    },
    related: {
      pages: ["devops-engineer", "site-reliability-engineer", "infrastructure-engineer"],
      roles: ["devops engineer", "infrastructure engineer", "sre engineer"]
    },
    ai: { mode: "safe" }
  },
  {
    slug: "site-reliability-engineer",
    type: "role",
    title: "Remote Site Reliability Engineer Jobs",
    description:
      "Remote SRE roles ensuring reliability, scalability, and performance of large-scale distributed systems and critical production services.",
    keywords: [
      "remote sre jobs",
      "site reliability engineer remote",
      "sre engineer jobs",
      "sre engineer remote",
      "site reliability engineering remote"
    ],
    filters: {
      roles: ["site reliability engineer", "sre engineer", "devops engineer"],
      skills: ["kubernetes", "observability", "monitoring", "incident response", "prometheus", "grafana", "alerting", "chaos engineering", "incident management", "slis/slos"],
      levels: ["mid-level", "senior"],
      locations: ["remote", "worldwide"]
    },
    related: {
      pages: ["devops-engineer", "cloud-engineer", "backend-developer"],
      roles: ["devops engineer", "platform engineer", "cloud engineer"]
    },
    ai: { mode: "safe" }
  },
  {
    slug: "infrastructure-engineer",
    type: "role",
    title: "Remote Infrastructure Engineer Jobs",
    description:
      "Remote Infrastructure Engineer roles designing, automating, and operating core infrastructure, networks, and platforms.",
    keywords: [
      "remote infrastructure engineer",
      "infrastructure engineer jobs",
      "infra engineer remote",
      "platform engineer remote",
      "infrastructure automation engineer"
    ],
    filters: {
      roles: ["infrastructure engineer", "platform engineer", "devops engineer"],
      skills: ["linux", "networking", "terraform", "kubernetes", "ansible", "monitoring", "security", "automation"],
      levels: ["mid-level", "senior"],
      locations: ["remote", "worldwide"]
    },
    related: {
      pages: ["devops-engineer", "cloud-engineer", "site-reliability-engineer"],
      roles: ["devops engineer", "cloud engineer", "platform engineer"]
    },
    ai: { mode: "safe" }
  },
  {
    slug: "data-engineer",
    type: "role",
    title: "Remote Data Engineer Jobs",
    description:
      "Remote Data Engineer roles building robust ETL pipelines, data warehouses, and analytics infrastructure.",
    keywords: [
      "remote data engineer",
      "data engineer jobs",
      "etl engineer remote",
      "data pipeline engineer",
      "etl developer remote"
    ],
    filters: {
      roles: ["data engineer", "etl engineer", "data pipeline engineer"],
      skills: ["python", "sql", "spark", "airflow", "dbt", "etl", "data pipelines", "snowflake", "kafka", "pandas"],
      levels: ["mid-level", "senior"],
      locations: ["remote", "worldwide"]
    },
    related: {
      pages: ["python-developer", "analytics-engineer", "data-scientist"],
      roles: ["analytics engineer", "data scientist", "python developer", "backend developer"]
    },
    ai: { mode: "safe" }
  },
  {
    slug: "ml-engineer",
    type: "role",
    title: "Remote Machine Learning Engineer Jobs",
    description:
      "Remote Machine Learning Engineer roles productionizing ML models, building pipelines, and working closely with data and product teams.",
    keywords: [
      "remote ml engineer",
      "machine learning engineer jobs",
      "ml engineer remote"
    ],
    filters: {
      roles: ["ml engineer", "machine learning engineer"],
      skills: ["python", "pytorch", "tensorflow", "mlops"],
      levels: ["mid-level", "senior"],
      locations: ["remote", "worldwide"]
    },
    related: {
      pages: ["data-scientist", "data-engineer", "ai-engineer"],
      roles: ["data scientist", "ai engineer"]
    },
    ai: { mode: "safe" }
  },
  {
    slug: "data-scientist",
    type: "role",
    title: "Remote Data Scientist Jobs",
    description:
      "Remote Data Scientist positions using statistics, experimentation, and machine learning to drive business and product decisions.",
    keywords: [
      "remote data scientist",
      "data scientist jobs",
      "ml remote roles"
    ],
    filters: {
      roles: ["data scientist", "applied scientist"],
      skills: ["python", "sql", "statistics", "machine learning"],
      levels: ["mid-level", "senior"],
      locations: ["remote", "worldwide"]
    },
    related: {
      pages: ["ml-engineer", "data-analyst", "analytics-engineer"],
      roles: ["ml engineer", "data analyst"]
    },
    ai: { mode: "safe" }
  },
  {
    slug: "analytics-engineer",
    type: "role",
    title: "Remote Analytics Engineer Jobs",
    description:
      "Remote Analytics Engineer roles building reliable analytics layers, semantic models, and BI foundations for data-driven teams.",
    keywords: [
      "remote analytics engineer",
      "analytics engineer jobs",
      "analytics engineering remote"
    ],
    filters: {
      roles: ["analytics engineer", "data engineer"],
      skills: ["sql", "dbt", "data modeling", "bi tools"],
      levels: ["mid-level", "senior"],
      locations: ["remote", "worldwide"]
    },
    related: {
      pages: ["data-engineer", "data-analyst"],
      roles: ["data engineer", "data analyst"]
    },
    ai: { mode: "safe" }
  },
  {
    slug: "product-manager",
    type: "role",
    title: "Remote Product Manager Jobs",
    description:
      "Lead strategy, roadmap, and cross-functional execution for product teams. Remote PM roles collaborating with engineering, design, data, and leadership.",
    keywords: [
      "remote product manager",
      "product manager jobs",
      "remote pm jobs",
      "product owner remote"
    ],
    filters: {
      roles: ["product manager", "senior product manager", "product owner"],
      skills: ["product strategy", "roadmapping", "analytics", "agile"],
      levels: ["mid-level", "senior"],
      locations: ["remote", "worldwide"]
    },
    related: {
      pages: ["product-owner", "technical-product-manager"],
      roles: ["product owner", "technical product manager"]
    },
    ai: { mode: "safe" }
  },
  {
    slug: "product-owner",
    type: "role",
    title: "Remote Product Owner Jobs",
    description:
      "Collaborate with engineering and stakeholders to define requirements, prioritize backlogs, and deliver high-impact product features.",
    keywords: [
      "remote product owner",
      "product owner jobs",
      "scrum product owner remote"
    ],
    filters: {
      roles: ["product owner", "product manager"],
      skills: ["agile", "scrum", "prioritization", "requirements"],
      levels: ["mid-level", "senior"],
      locations: ["remote"]
    },
    related: {
      pages: ["product-manager", "scrum-master"],
      roles: ["product manager", "scrum master"]
    },
    ai: { mode: "safe" }
  },
  {
    slug: "technical-product-manager",
    type: "role",
    title: "Remote Technical Product Manager Jobs",
    description:
      "Bridge engineering and product strategy. TPMs define technical requirements, manage integrations, and support technical decision-making.",
    keywords: [
      "remote technical product manager",
      "tpm jobs remote",
      "technical pm jobs"
    ],
    filters: {
      roles: ["technical product manager", "product manager"],
      skills: ["apis", "architecture", "technical writing", "product strategy"],
      levels: ["mid-level", "senior"],
      locations: ["remote", "worldwide"]
    },
    related: {
      pages: ["product-manager", "backend-developer"],
      roles: ["product manager", "software engineer"]
    },
    ai: { mode: "safe" }
  },
  {
    slug: "scrum-master",
    type: "role",
    title: "Remote Scrum Master Jobs",
    description:
      "Guide agile ceremonies, unblock teams, and drive continuous improvement for distributed engineering teams.",
    keywords: [
      "remote scrum master",
      "scrum master jobs",
      "agile coach remote"
    ],
    filters: {
      roles: ["scrum master", "agile coach"],
      skills: ["agile", "scrum", "facilitation", "team leadership"],
      levels: ["mid-level", "senior"],
      locations: ["remote"]
    },
    related: {
      pages: ["product-owner", "project-manager"],
      roles: ["agile coach", "project manager"]
    },
    ai: { mode: "safe" }
  },
  {
    slug: "project-manager",
    type: "role",
    title: "Remote Project Manager Jobs",
    description:
      "Remote PM roles coordinating cross-team execution, timelines, scope, budget, and delivery at scale.",
    keywords: [
      "remote project manager",
      "project manager jobs",
      "remote pm jobs"
    ],
    filters: {
      roles: ["project manager", "program manager"],
      skills: ["planning", "communication", "risk management", "leadership"],
      levels: ["mid-level", "senior"],
      locations: ["remote", "worldwide"]
    },
    related: {
      pages: ["program-manager", "scrum-master"],
      roles: ["program manager", "scrum master"]
    },
    ai: { mode: "safe" }
  },
  {
    slug: "program-manager",
    type: "role",
    title: "Remote Program Manager Jobs",
    description:
      "Coordinate multi-team and multi-stream work across complex initiatives, ensuring alignment and successful delivery.",
    keywords: [
      "remote program manager",
      "program manager jobs",
      "program management remote"
    ],
    filters: {
      roles: ["program manager", "project manager"],
      skills: ["coordination", "cross-functional leadership", "operations"],
      levels: ["senior"],
      locations: ["remote", "worldwide"]
    },
    related: {
      pages: ["project-manager", "product-manager"],
      roles: ["project manager", "product manager"]
    },
    ai: { mode: "safe" }
  },
  {
    slug: "ui-ux-designer",
    type: "role",
    title: "Remote UI/UX Designer Jobs",
    description:
      "Design intuitive, beautiful digital experiences. Work cross-functionally with product and engineering on remote-first teams.",
    keywords: [
      "remote ui designer",
      "remote ux designer",
      "ui ux jobs remote"
    ],
    filters: {
      roles: ["ui designer", "ux designer", "product designer"],
      skills: ["figma", "ux research", "ui design", "prototyping"],
      levels: ["junior", "mid-level", "senior"],
      locations: ["remote"]
    },
    related: {
      pages: ["product-designer", "frontend-developer"],
      roles: ["product designer", "frontend developer"]
    },
    ai: { mode: "safe" }
  },
  {
    slug: "product-designer",
    type: "role",
    title: "Remote Product Designer Jobs",
    description:
      "Create user-centric product experiences, balancing aesthetics, usability, and business goals.",
    keywords: [
      "remote product designer",
      "product designer jobs",
      "ux product design remote"
    ],
    filters: {
      roles: ["product designer", "ui designer", "ux designer"],
      skills: ["figma", "wireframing", "interaction design", "design systems"],
      levels: ["mid-level", "senior"],
      locations: ["remote", "worldwide"]
    },
    related: {
      pages: ["ui-ux-designer", "frontend-developer"],
      roles: ["ui designer", "ux designer"]
    },
    ai: { mode: "safe" }
  },
  {
    slug: "qa-engineer",
    type: "role",
    title: "Remote QA Engineer Jobs",
    description:
      "Remote QA roles ensuring product reliability through manual and automated testing workflows.",
    keywords: [
      "remote qa engineer",
      "qa tester remote",
      "quality assurance jobs"
    ],
    filters: {
      roles: ["qa engineer", "manual tester", "automation tester"],
      skills: ["manual testing", "automation", "selenium", "cypress"],
      levels: ["junior", "mid-level", "senior"],
      locations: ["remote"]
    },
    related: {
      pages: ["test-engineer", "software-tester"],
      roles: ["test engineer", "software tester"]
    },
    ai: { mode: "safe" }
  },
  {
    slug: "data-analyst",
    type: "role",
    title: "Remote Data Analyst Jobs",
    description:
      "Remote Data Analyst roles analyzing business, product, marketing, and operational data to drive decision making.",
    keywords: [
      "remote data analyst",
      "data analyst jobs",
      "analytics remote"
    ],
    filters: {
      roles: ["data analyst", "business analyst", "product analyst"],
      skills: ["sql", "excel", "tableau", "statistics"],
      levels: ["junior", "mid-level"],
      locations: ["remote", "worldwide"]
    },
    related: {
      pages: ["data-scientist", "analytics-engineer"],
      roles: ["data scientist", "analytics engineer"]
    },
    ai: { mode: "safe" }
  },
  {
    slug: "security-engineer",
    type: "role",
    title: "Remote Security Engineer Jobs",
    description:
      "Remote Security Engineer roles designing and implementing security controls, hardening systems, and protecting applications and infrastructure.",
    keywords: [
      "remote security engineer",
      "application security jobs",
      "security engineer remote"
    ],
    filters: {
      roles: ["security engineer", "information security engineer"],
      skills: ["threat modeling", "security reviews", "secure coding", "risk assessment"],
      levels: ["mid-level", "senior"],
      locations: ["remote", "worldwide"]
    },
    related: {
      pages: ["appsec-engineer", "cloud-security-engineer"],
      roles: ["application security engineer", "cloud security engineer"]
    },
    ai: { mode: "safe" }
  },
  {
    slug: "appsec-engineer",
    type: "role",
    title: "Remote Application Security Engineer Jobs",
    description:
      "Remote AppSec roles focused on securing web and mobile applications through code review, tooling, and partnership with engineering teams.",
    keywords: [
      "remote appsec engineer",
      "application security engineer jobs",
      "appsec remote"
    ],
    filters: {
      roles: ["application security engineer", "security engineer"],
      skills: ["static analysis", "dynamic analysis", "secure coding", "threat modeling"],
      levels: ["mid-level", "senior"],
      locations: ["remote", "worldwide"]
    },
    related: {
      pages: ["security-engineer", "backend-developer"],
      roles: ["security engineer", "backend developer"]
    },
    ai: { mode: "safe" }
  },
  {
    slug: "cloud-security-engineer",
    type: "role",
    title: "Remote Cloud Security Engineer Jobs",
    description:
      "Remote Cloud Security Engineer roles securing AWS, GCP, Azure environments with best practices, tooling, and monitoring.",
    keywords: [
      "remote cloud security engineer",
      "cloud security jobs",
      "aws security engineer"
    ],
    filters: {
      roles: ["cloud security engineer", "security engineer", "cloud engineer"],
      skills: ["aws", "gcp", "azure", "iam", "network security"],
      levels: ["mid-level", "senior"],
      locations: ["remote", "worldwide"]
    },
    related: {
      pages: ["cloud-engineer", "security-engineer"],
      roles: ["cloud engineer", "security engineer"]
    },
    ai: { mode: "safe" }
  },
  {
    slug: "pentester",
    type: "role",
    title: "Remote Penetration Tester Jobs",
    description:
      "Remote penetration testing roles simulating real-world attacks to identify security weaknesses across applications and infrastructure.",
    keywords: [
      "remote penetration tester",
      "pentester jobs",
      "offensive security remote"
    ],
    filters: {
      roles: ["penetration tester", "security consultant", "offensive security engineer"],
      skills: ["web exploitation", "network exploitation", "reconnaissance", "report writing"],
      levels: ["mid-level", "senior"],
      locations: ["remote", "worldwide"]
    },
    related: {
      pages: ["security-engineer", "appsec-engineer"],
      roles: ["security engineer", "application security engineer"]
    },
    ai: { mode: "safe" }
  },
  {
    slug: "digital-marketer",
    type: "role",
    title: "Remote Digital Marketer Jobs",
    description:
      "Remote Digital Marketing roles planning and executing campaigns across paid, organic, email, and social channels.",
    keywords: [
      "remote digital marketer",
      "digital marketing jobs",
      "performance marketing remote"
    ],
    filters: {
      roles: ["digital marketer", "performance marketer", "growth marketer"],
      skills: ["paid ads", "analytics", "email marketing", "landing pages"],
      levels: ["junior", "mid-level", "senior"],
      locations: ["remote", "worldwide"]
    },
    related: {
      pages: ["seo-specialist", "content-marketer"],
      roles: ["seo specialist", "content marketer"]
    },
    ai: { mode: "safe" }
  },
  {
    slug: "seo-specialist",
    type: "role",
    title: "Remote SEO Specialist Jobs",
    description:
      "Remote SEO roles focused on technical SEO, on-page optimization, content strategy, and search performance tracking.",
    keywords: [
      "remote seo specialist",
      "seo jobs remote",
      "search engine optimization jobs"
    ],
    filters: {
      roles: ["seo specialist", "seo manager"],
      skills: ["keyword research", "on-page seo", "technical seo", "link building"],
      levels: ["mid-level", "senior"],
      locations: ["remote", "worldwide"]
    },
    related: {
      pages: ["digital-marketer", "content-marketer"],
      roles: ["digital marketer", "content marketer"]
    },
    ai: { mode: "safe" }
  },
  {
    slug: "content-marketer",
    type: "role",
    title: "Remote Content Marketer Jobs",
    description:
      "Remote Content Marketing roles planning and producing content to drive awareness, acquisition, and retention.",
    keywords: [
      "remote content marketer",
      "content marketing jobs",
      "b2b content marketer remote"
    ],
    filters: {
      roles: ["content marketer", "content strategist"],
      skills: ["content strategy", "copywriting", "seo", "editorial planning"],
      levels: ["mid-level", "senior"],
      locations: ["remote", "worldwide"]
    },
    related: {
      pages: ["seo-specialist", "copywriter"],
      roles: ["seo specialist", "copywriter"]
    },
    ai: { mode: "safe" }
  },
  {
    slug: "account-executive",
    type: "role",
    title: "Remote Account Executive Jobs",
    description:
      "Remote AE roles owning end-to-end sales cycles from discovery to close for SaaS and B2B products.",
    keywords: [
      "remote account executive",
      "saas sales jobs",
      "ae jobs remote"
    ],
    filters: {
      roles: ["account executive", "sales executive"],
      skills: ["prospecting", "demoing", "negotiation", "pipeline management"],
      levels: ["mid-level", "senior"],
      locations: ["remote", "worldwide"]
    },
    related: {
      pages: ["sales-representative", "customer-success-manager"],
      roles: ["sales representative", "customer success manager"]
    },
    ai: { mode: "safe" }
  },
  {
    slug: "customer-success-manager",
    type: "role",
    title: "Remote Customer Success Manager Jobs",
    description:
      "Remote CSM roles driving adoption, retention, and expansion by partnering closely with customers and internal teams.",
    keywords: [
      "remote customer success manager",
      "csm jobs remote",
      "customer success jobs"
    ],
    filters: {
      roles: ["customer success manager", "customer success lead"],
      skills: ["onboarding", "account management", "relationship management", "upsell"],
      levels: ["mid-level", "senior"],
      locations: ["remote", "worldwide"]
    },
    related: {
      pages: ["account-executive", "customer-support-specialist"],
      roles: ["account executive", "customer support specialist"]
    },
    ai: { mode: "safe" }
  },
  {
    slug: "recruiter",
    type: "role",
    title: "Remote Recruiter Jobs",
    description:
      "Remote Recruiter roles sourcing, screening, and closing candidates for fast-growing startups and established companies.",
    keywords: [
      "remote recruiter jobs",
      "talent acquisition remote",
      "technical recruiter jobs"
    ],
    filters: {
      roles: ["recruiter", "technical recruiter", "talent acquisition specialist"],
      skills: ["sourcing", "candidate experience", "stakeholder management", "ats tools"],
      levels: ["junior", "mid-level", "senior"],
      locations: ["remote", "worldwide"]
    },
    related: {
      pages: ["talent-acquisition-specialist", "hr-generalist"],
      roles: ["talent acquisition specialist", "hr generalist"]
    },
    ai: { mode: "safe" }
  },
  {
    slug: "hr-generalist",
    type: "role",
    title: "Remote HR Generalist Jobs",
    description:
      "Remote HR Generalist roles handling core HR operations including onboarding, employee relations, compliance, and people support across distributed teams.",
    keywords: [
      "remote hr generalist",
      "hr jobs remote",
      "human resources remote"
    ],
    filters: {
      roles: ["hr generalist", "people operations"],
      skills: ["onboarding", "policy management", "employee relations", "hr systems"],
      levels: ["junior", "mid-level"],
      locations: ["remote", "worldwide"]
    },
    related: {
      pages: ["recruiter", "talent-acquisition-specialist"],
      roles: ["recruiter", "people operations specialist"]
    },
    ai: { mode: "safe" }
  },
  {
    slug: "talent-acquisition-specialist",
    type: "role",
    title: "Remote Talent Acquisition Specialist Jobs",
    description:
      "Remote TA Specialist roles sourcing, interviewing, and closing top talent across engineering, product, and design functions.",
    keywords: [
      "remote talent acquisition",
      "talent acquisition specialist jobs",
      "technical sourcing remote"
    ],
    filters: {
      roles: ["talent acquisition specialist", "technical recruiter"],
      skills: ["sourcing", "interviewing", "closing", "employer branding"],
      levels: ["mid-level"],
      locations: ["remote", "worldwide"]
    },
    related: {
      pages: ["recruiter", "hr-generalist"],
      roles: ["recruiter", "hr generalist"]
    },
    ai: { mode: "safe" }
  },
  {
    slug: "copywriter",
    type: "role",
    title: "Remote Copywriter Jobs",
    description:
      "Remote Copywriter roles crafting persuasive, high-converting copy for marketing, product, email, and landing pages.",
    keywords: [
      "remote copywriter",
      "copywriting jobs",
      "marketing copywriter remote"
    ],
    filters: {
      roles: ["copywriter", "content writer"],
      skills: ["copywriting", "editing", "storytelling", "seo"],
      levels: ["junior", "mid-level"],
      locations: ["remote", "worldwide"]
    },
    related: {
      pages: ["content-marketer", "technical-writer"],
      roles: ["content marketer", "editor"]
    },
    ai: { mode: "safe" }
  },
  {
    slug: "technical-writer",
    type: "role",
    title: "Remote Technical Writer Jobs",
    description:
      "Remote Technical Writer roles producing developer documentation, API references, product guides, and internal knowledge bases.",
    keywords: [
      "remote technical writer",
      "technical documentation jobs",
      "api writer remote"
    ],
    filters: {
      roles: ["technical writer", "documentation specialist"],
      skills: ["technical writing", "api docs", "tutorial writing"],
      levels: ["mid-level"],
      locations: ["remote", "worldwide"]
    },
    related: {
      pages: ["copywriter", "product-manager"],
      roles: ["copywriter", "product manager"]
    },
    ai: { mode: "safe" }
  },
  {
    slug: "business-analyst",
    type: "role",
    title: "Remote Business Analyst Jobs",
    description:
      "Remote Business Analyst roles analyzing processes, requirements, and business needs to support data-driven decisions and cross-functional alignment.",
    keywords: [
      "remote business analyst",
      "business analyst jobs",
      "ba jobs remote"
    ],
    filters: {
      roles: ["business analyst", "operations analyst"],
      skills: ["requirements gathering", "process mapping", "sql", "analytics"],
      levels: ["mid-level"],
      locations: ["remote", "worldwide"]
    },
    related: {
      pages: ["data-analyst", "product-manager"],
      roles: ["data analyst", "product manager"]
    },
    ai: { mode: "safe" }
  },
  {
    slug: "marketing-analyst",
    type: "role",
    title: "Remote Marketing Analyst Jobs",
    description:
      "Remote Marketing Analyst roles measuring marketing performance, attribution, funnel metrics, and campaign insights.",
    keywords: [
      "remote marketing analyst",
      "marketing analytics jobs",
      "digital marketing analyst remote"
    ],
    filters: {
      roles: ["marketing analyst", "growth analyst"],
      skills: ["analytics", "sql", "google analytics", "experimentation"],
      levels: ["junior", "mid-level"],
      locations: ["remote", "worldwide"]
    },
    related: {
      pages: ["digital-marketer", "data-analyst"],
      roles: ["digital marketer", "data analyst"]
    },
    ai: { mode: "safe" }
  },
  {
    slug: "virtual-assistant",
    type: "role",
    title: "Remote Virtual Assistant Jobs",
    description:
      "Remote Virtual Assistant roles supporting founders and teams with scheduling, communication, research, and administrative operations.",
    keywords: [
      "remote virtual assistant",
      "va jobs remote",
      "assistant jobs remote"
    ],
    filters: {
      roles: ["virtual assistant", "executive assistant"],
      skills: ["communication", "organization", "admin support"],
      levels: ["junior", "mid-level"],
      locations: ["remote", "worldwide"]
    },
    related: {
      pages: ["executive-assistant", "operations-manager"],
      roles: ["executive assistant", "operations manager"]
    },
    ai: { mode: "safe" }
  },
  {
    slug: "executive-assistant",
    type: "role",
    title: "Remote Executive Assistant Jobs",
    description:
      "Remote EA roles providing high-level administrative and operational support to executives, founders, and cross-functional leaders.",
    keywords: [
      "remote executive assistant",
      "ea jobs remote",
      "executive admin remote"
    ],
    filters: {
      roles: ["executive assistant", "operations assistant"],
      skills: ["calendar management", "communication", "coordination"],
      levels: ["mid-level", "senior"],
      locations: ["remote"]
    },
    related: {
      pages: ["virtual-assistant", "operations-manager"],
      roles: ["virtual assistant", "operations manager"]
    },
    ai: { mode: "safe" }
  },
  {
    slug: "sales-representative",
    type: "role",
    title: "Remote Sales Representative Jobs",
    description:
      "Remote Sales Representative roles acquiring customers through outreach, demos, and pipeline execution.",
    keywords: [
      "remote sales representative",
      "sales rep jobs remote",
      "inside sales remote"
    ],
    filters: {
      roles: ["sales representative", "sales executive"],
      skills: ["prospecting", "outreach", "crm usage", "closing"],
      levels: ["junior", "mid-level"],
      locations: ["remote", "worldwide"]
    },
    related: {
      pages: ["account-executive", "customer-success-manager"],
      roles: ["account executive", "customer success manager"]
    },
    ai: { mode: "safe" }
  },
  {
    slug: "operations-manager",
    type: "role",
    title: "Remote Operations Manager Jobs",
    description:
      "Remote Operations Manager roles streamlining processes, improving workflows, and coordinating cross-functional operational execution.",
    keywords: [
      "remote operations manager",
      "operations manager jobs",
      "ops manager remote"
    ],
    filters: {
      roles: ["operations manager", "business operations"],
      skills: ["process improvement", "project management", "communication"],
      levels: ["mid-level", "senior"],
      locations: ["remote", "worldwide"]
    },
    related: {
      pages: ["executive-assistant", "program-manager"],
      roles: ["executive assistant", "program manager"]
    },
    ai: { mode: "safe" }
  }
];

