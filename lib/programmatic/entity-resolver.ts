import { ProgrammaticRoleConfig, ProgrammaticRoleSlug } from "./types";
import { getSiteUrl } from "@/lib/site";
import { getSkillPath } from "./data/skill-map";

/**
 * Get the canonical path for a role slug
 * Always returns /remote-jobs/{slug} for now
 * Future: may return query-based paths like /jobs?role={slug}
 */
export function getRolePath(slug: string): string {
  return `/remote-jobs/${slug}`;
}

/**
 * Resolve legacy skill slug to canonical search URL
 * Used for redirecting old /remote-jobs/skills/{slug} → /jobs?q={slug}
 * @param slug - Legacy skill slug (e.g., "python", "react", "node-js")
 * @returns Canonical skill search URL (e.g., "/jobs?q=python")
 */
export function resolveLegacySkillSlug(slug: string): string {
  return getSkillPath(slug);
}

/**
 * Normalize skill parameter to canonical query parameter
 * All skill searches should use q= for consistent results
 * @param skill - Skill slug (e.g., "python", "react", "javascript")
 * @returns Canonical search URL using q= parameter (e.g., "/jobs?q=python")
 */
export function normalizeQueryFromSkill(skill: string): string {
  return `/jobs?q=${encodeURIComponent(skill)}`;
}

/**
 * Normalize category parameter to canonical query parameter
 * All category searches should use q= for consistent results
 * @param category - Category slug (e.g., "engineering", "design", "marketing")
 * @returns Canonical search URL using q= parameter (e.g., "/jobs?q=engineering")
 */
export function normalizeQueryFromCategory(category: string): string {
  return `/jobs?q=${encodeURIComponent(category)}`;
}

/**
 * Resolves a role slug to its configuration
 * Returns null if slug is not supported
 */
export function resolveProgrammaticRole(
  slug: string
): ProgrammaticRoleConfig | null {
  const baseUrl = getSiteUrl();

  switch (slug) {
    case "data-entry":
      return {
        slug: "data-entry",
        label: "Data Entry",
        h1: "Remote Data Entry Jobs",
        seoTitle: "Data Entry Remote Jobs - WorkAnywhere.pro",
        seoDescription:
          "Find remote data entry jobs from verified companies worldwide. Browse data entry specialist and data operations positions updated daily.",
        path: "/remote-jobs/data-entry",
        canonicalUrl: `${baseUrl}/remote-jobs/data-entry`,
      };

    case "virtual-assistant":
      return {
        slug: "virtual-assistant",
        label: "Virtual Assistant",
        h1: "Remote Virtual Assistant Jobs",
        seoTitle: "Virtual Assistant Remote Jobs - WorkAnywhere.pro",
        seoDescription:
          "Find remote virtual assistant jobs from verified companies worldwide. Browse executive assistant and administrative support positions updated daily.",
        path: "/remote-jobs/virtual-assistant",
        canonicalUrl: `${baseUrl}/remote-jobs/virtual-assistant`,
      };

    case "customer-support":
      return {
        slug: "customer-support",
        label: "Customer Support",
        h1: "Remote Customer Support Jobs",
        seoTitle: "Customer Support Remote Jobs - WorkAnywhere.pro",
        seoDescription:
          "Find remote customer support jobs from verified companies worldwide. Browse customer service, help desk, and support specialist positions updated daily.",
        path: "/remote-jobs/customer-support",
        canonicalUrl: `${baseUrl}/remote-jobs/customer-support`,
      };

    case "software-engineer":
      return {
        slug: "software-engineer",
        label: "Software Engineer",
        h1: "Remote Software Engineer Jobs",
        seoTitle: "Software Engineer Remote Jobs - WorkAnywhere.pro",
        seoDescription:
          "Find remote software engineer jobs from verified companies worldwide. Browse full-stack, backend, and frontend developer positions updated daily.",
        path: "/remote-jobs/software-engineer",
        canonicalUrl: `${baseUrl}/remote-jobs/software-engineer`,
      };

    case "product-manager":
      return {
        slug: "product-manager",
        label: "Product Manager",
        h1: "Remote Product Manager Jobs",
        seoTitle: "Product Manager Remote Jobs - WorkAnywhere.pro",
        seoDescription:
          "Find remote product manager jobs from verified companies worldwide. Browse product owner and product strategy positions updated daily.",
        path: "/remote-jobs/product-manager",
        canonicalUrl: `${baseUrl}/remote-jobs/product-manager`,
      };

    case "sales-representative":
      return {
        slug: "sales-representative",
        label: "Sales Representative",
        h1: "Remote Sales Representative Jobs",
        seoTitle: "Sales Representative Remote Jobs - WorkAnywhere.pro",
        seoDescription:
          "Find remote sales representative jobs from verified companies worldwide. Browse account executive and sales development positions updated daily.",
        path: "/remote-jobs/sales-representative",
        canonicalUrl: `${baseUrl}/remote-jobs/sales-representative`,
      };

    case "marketing-specialist":
      return {
        slug: "marketing-specialist",
        label: "Marketing Specialist",
        h1: "Remote Marketing Specialist Jobs",
        seoTitle: "Marketing Specialist Remote Jobs - WorkAnywhere.pro",
        seoDescription:
          "Find remote marketing specialist jobs from verified companies worldwide. Browse digital marketing and growth marketing positions updated daily.",
        path: "/remote-jobs/marketing-specialist",
        canonicalUrl: `${baseUrl}/remote-jobs/marketing-specialist`,
      };

    case "social-media-manager":
      return {
        slug: "social-media-manager",
        label: "Social Media Manager",
        h1: "Remote Social Media Manager Jobs",
        seoTitle: "Social Media Manager Remote Jobs - WorkAnywhere.pro",
        seoDescription:
          "Find remote social media manager jobs from verified companies worldwide. Browse social media strategist and content manager positions updated daily.",
        path: "/remote-jobs/social-media-manager",
        canonicalUrl: `${baseUrl}/remote-jobs/social-media-manager`,
      };

    case "copywriter":
      return {
        slug: "copywriter",
        label: "Copywriter",
        h1: "Remote Copywriter Jobs",
        seoTitle: "Copywriter Remote Jobs - WorkAnywhere.pro",
        seoDescription:
          "Find remote copywriter jobs from verified companies worldwide. Browse marketing copywriter and conversion copywriter positions updated daily.",
        path: "/remote-jobs/copywriter",
        canonicalUrl: `${baseUrl}/remote-jobs/copywriter`,
      };

    case "customer-success-manager":
      return {
        slug: "customer-success-manager",
        label: "Customer Success Manager",
        h1: "Remote Customer Success Manager Jobs",
        seoTitle: "Customer Success Manager Remote Jobs - WorkAnywhere.pro",
        seoDescription:
          "Find remote customer success manager jobs from verified companies worldwide. Browse client success and account management positions updated daily.",
        path: "/remote-jobs/customer-success-manager",
        canonicalUrl: `${baseUrl}/remote-jobs/customer-success-manager`,
      };

    case "react-developer":
      return {
        slug: "react-developer",
        label: "React Developer",
        h1: "Remote React Developer Jobs",
        seoTitle: "Remote React Developer Jobs - WorkAnywhere.pro",
        seoDescription:
          "Discover remote React Developer roles at product-focused companies. Work on modern web applications using React, TypeScript, and advanced UI patterns.",
        path: "/remote-jobs/react-developer",
        canonicalUrl: `${baseUrl}/remote-jobs/react-developer`,
      };

    case "frontend-developer":
      return {
        slug: "frontend-developer",
        label: "Frontend Developer",
        h1: "Remote Frontend Developer Jobs",
        seoTitle: "Remote Frontend Developer Jobs - WorkAnywhere.pro",
        seoDescription:
          "Explore remote Frontend Developer roles creating beautiful, user-friendly web interfaces across modern frameworks like React, Vue, and Angular.",
        path: "/remote-jobs/frontend-developer",
        canonicalUrl: `${baseUrl}/remote-jobs/frontend-developer`,
      };

    case "react-native-developer":
      return {
        slug: "react-native-developer",
        label: "React Native Developer",
        h1: "Remote React Native Developer Jobs",
        seoTitle: "Remote React Native Developer Jobs - WorkAnywhere.pro",
        seoDescription:
          "Find remote React Native Developer roles building cross-platform mobile apps from a single JavaScript or TypeScript codebase.",
        path: "/remote-jobs/react-native-developer",
        canonicalUrl: `${baseUrl}/remote-jobs/react-native-developer`,
      };

    case "backend-developer":
      return {
        slug: "backend-developer",
        label: "Backend Developer",
        h1: "Remote Backend Developer Jobs",
        seoTitle: "Remote Backend Developer Jobs - WorkAnywhere.pro",
        seoDescription:
          "Find remote Backend Developer roles working on APIs, distributed systems, microservices, and cloud-native backends.",
        path: "/remote-jobs/backend-developer",
        canonicalUrl: `${baseUrl}/remote-jobs/backend-developer`,
      };

    case "fullstack-developer":
      return {
        slug: "fullstack-developer",
        label: "Fullstack Developer",
        h1: "Remote Fullstack Developer Jobs",
        seoTitle: "Remote Fullstack Developer Jobs - WorkAnywhere.pro",
        seoDescription:
          "Browse remote Fullstack Developer positions building full end-to-end features across frontend and backend layers.",
        path: "/remote-jobs/fullstack-developer",
        canonicalUrl: `${baseUrl}/remote-jobs/fullstack-developer`,
      };

    case "nodejs-developer":
      return {
        slug: "nodejs-developer",
        label: "Node.js Developer",
        h1: "Remote Node.js Developer Jobs",
        seoTitle: "Remote Node.js Developer Jobs - WorkAnywhere.pro",
        seoDescription:
          "Work on highly scalable backends and microservices using Node.js, TypeScript, and cloud environments.",
        path: "/remote-jobs/nodejs-developer",
        canonicalUrl: `${baseUrl}/remote-jobs/nodejs-developer`,
      };

    case "python-developer":
      return {
        slug: "python-developer",
        label: "Python Developer",
        h1: "Remote Python Developer Jobs",
        seoTitle: "Remote Python Developer Jobs - WorkAnywhere.pro",
        seoDescription:
          "Explore remote Python Developer roles across SaaS, data engineering, automation, and backend development.",
        path: "/remote-jobs/python-developer",
        canonicalUrl: `${baseUrl}/remote-jobs/python-developer`,
      };

    case "golang-developer":
      return {
        slug: "golang-developer",
        label: "Golang Developer",
        h1: "Remote Golang Developer Jobs",
        seoTitle: "Remote Golang Developer Jobs - WorkAnywhere.pro",
        seoDescription:
          "Discover remote Golang Developer positions working on distributed systems, cloud-native backends, and high-performance APIs.",
        path: "/remote-jobs/golang-developer",
        canonicalUrl: `${baseUrl}/remote-jobs/golang-developer`,
      };

    case "mobile-developer":
      return {
        slug: "mobile-developer",
        label: "Mobile Developer",
        h1: "Remote Mobile Developer Jobs",
        seoTitle: "Remote Mobile Developer Jobs - WorkAnywhere.pro",
        seoDescription:
          "Remote roles building cross-platform or native apps for iOS and Android using Swift, Kotlin, React Native, or Flutter.",
        path: "/remote-jobs/mobile-developer",
        canonicalUrl: `${baseUrl}/remote-jobs/mobile-developer`,
      };

    case "android-developer":
      return {
        slug: "android-developer",
        label: "Android Developer",
        h1: "Remote Android Developer Jobs",
        seoTitle: "Remote Android Developer Jobs - WorkAnywhere.pro",
        seoDescription:
          "Remote Android Developer roles building native Android apps with Kotlin and modern Android tooling like Jetpack and Compose.",
        path: "/remote-jobs/android-developer",
        canonicalUrl: `${baseUrl}/remote-jobs/android-developer`,
      };

    case "ios-developer":
      return {
        slug: "ios-developer",
        label: "iOS Developer",
        h1: "Remote iOS Developer Jobs",
        seoTitle: "Remote iOS Developer Jobs - WorkAnywhere.pro",
        seoDescription:
          "Remote iOS Developer positions building high-quality native iOS apps using Swift and advanced Apple frameworks.",
        path: "/remote-jobs/ios-developer",
        canonicalUrl: `${baseUrl}/remote-jobs/ios-developer`,
      };

    case "devops-engineer":
      return {
        slug: "devops-engineer",
        label: "DevOps Engineer",
        h1: "Remote DevOps Engineer Jobs",
        seoTitle: "Remote DevOps Engineer Jobs - WorkAnywhere.pro",
        seoDescription:
          "Remote DevOps Engineer roles focused on CI/CD, observability, monitoring, and automating infrastructure for modern engineering teams.",
        path: "/remote-jobs/devops-engineer",
        canonicalUrl: `${baseUrl}/remote-jobs/devops-engineer`,
      };

    case "cloud-engineer":
      return {
        slug: "cloud-engineer",
        label: "Cloud Engineer",
        h1: "Remote Cloud Engineer Jobs",
        seoTitle: "Remote Cloud Engineer Jobs - WorkAnywhere.pro",
        seoDescription:
          "Discover remote Cloud Engineer roles managing infrastructure and platforms on AWS, GCP, Azure, and other cloud providers.",
        path: "/remote-jobs/cloud-engineer",
        canonicalUrl: `${baseUrl}/remote-jobs/cloud-engineer`,
      };

    case "site-reliability-engineer":
      return {
        slug: "site-reliability-engineer",
        label: "Site Reliability Engineer",
        h1: "Remote Site Reliability Engineer Jobs",
        seoTitle: "Remote Site Reliability Engineer Jobs - WorkAnywhere.pro",
        seoDescription:
          "Remote SRE roles ensuring reliability, scalability, and performance of large-scale distributed systems and critical production services.",
        path: "/remote-jobs/site-reliability-engineer",
        canonicalUrl: `${baseUrl}/remote-jobs/site-reliability-engineer`,
      };

    case "infrastructure-engineer":
      return {
        slug: "infrastructure-engineer",
        label: "Infrastructure Engineer",
        h1: "Remote Infrastructure Engineer Jobs",
        seoTitle: "Remote Infrastructure Engineer Jobs - WorkAnywhere.pro",
        seoDescription:
          "Remote Infrastructure Engineer roles designing, automating, and operating core infrastructure, networks, and platforms.",
        path: "/remote-jobs/infrastructure-engineer",
        canonicalUrl: `${baseUrl}/remote-jobs/infrastructure-engineer`,
      };

    case "data-engineer":
      return {
        slug: "data-engineer",
        label: "Data Engineer",
        h1: "Remote Data Engineer Jobs",
        seoTitle: "Remote Data Engineer Jobs - WorkAnywhere.pro",
        seoDescription:
          "Remote Data Engineer roles building robust ETL pipelines, data warehouses, and analytics infrastructure.",
        path: "/remote-jobs/data-engineer",
        canonicalUrl: `${baseUrl}/remote-jobs/data-engineer`,
      };

    default:
      return null;
  }
}

