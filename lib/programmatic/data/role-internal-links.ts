import { CANONICAL_ROLE_SLUG_SET } from "./roles.config";

export type InternalLinkItem = {
  slug: string; // "/remote-jobs/backend-developer"
  label: string; // "Backend Developer"
};

export type RoleInternalLinksConfig = {
  moreInRole: InternalLinkItem[];
  peopleAlsoSearchFor: InternalLinkItem[];
};

export const roleInternalLinksConfig: Record<
  string,
  RoleInternalLinksConfig
> = {
  "backend-developer": {
    moreInRole: [
      { slug: "/remote-jobs/golang-developer", label: "Golang Developer" },
      { slug: "/remote-jobs/nodejs-developer", label: "Node.js Developer" },
      { slug: "/remote-jobs/python-developer", label: "Python Developer" },
      {
        slug: "/remote-jobs/fullstack-developer",
        label: "Fullstack Developer",
      },
      { slug: "/remote-jobs/data-engineer", label: "Data Engineer" },
      { slug: "/remote-jobs/java-developer", label: "Java Developer" },
      { slug: "/remote-jobs/ruby-developer", label: "Ruby Developer" },
      { slug: "/remote-jobs/php-developer", label: "PHP Developer" },
    ],
    peopleAlsoSearchFor: [
      { slug: "/remote-jobs/backend-engineer", label: "Backend Engineer" },
      { slug: "/remote-jobs/devops-engineer", label: "DevOps Engineer" },
      { slug: "/remote-jobs/software-engineer", label: "Software Engineer" },
      {
        slug: "/remote-jobs/database-administrator",
        label: "Database Administrator",
      },
    ],
  },

  "software-engineer": {
    moreInRole: [
      {
        slug: "/remote-jobs/fullstack-developer",
        label: "Fullstack Developer",
      },
      {
        slug: "/remote-jobs/backend-developer",
        label: "Backend Developer",
      },
      {
        slug: "/remote-jobs/frontend-developer",
        label: "Frontend Developer",
      },
      { slug: "/remote-jobs/devops-engineer", label: "DevOps Engineer" },
      { slug: "/remote-jobs/data-engineer", label: "Data Engineer" },
      {
        slug: "/remote-jobs/mobile-developer",
        label: "Mobile Developer",
      },
      { slug: "/remote-jobs/qa-engineer", label: "QA Engineer" },
      {
        slug: "/remote-jobs/solutions-architect",
        label: "Solutions Architect",
      },
    ],
    peopleAlsoSearchFor: [
      {
        slug: "/remote-jobs/senior-software-engineer",
        label: "Senior Software Engineer",
      },
      { slug: "/remote-jobs/staff-engineer", label: "Staff Engineer" },
      {
        slug: "/remote-jobs/principal-engineer",
        label: "Principal Engineer",
      },
      {
        slug: "/remote-jobs/engineering-manager",
        label: "Engineering Manager",
      },
    ],
  },

  // Canonical engineer roles - explicit support for engineer-based slugs
  // Fix: Added frontend-engineer and backend-engineer to resolve missing "More in [Role]" blocks
  // on canonical role pages (/remote-jobs/frontend-engineer, /remote-jobs/backend-engineer)
  "frontend-engineer": {
    moreInRole: [
      { slug: "/remote-jobs/react-developer", label: "React Developer" },
      { slug: "/remote-jobs/vue-developer", label: "Vue.js Developer" },
      { slug: "/remote-jobs/angular-developer", label: "Angular Developer" },
      {
        slug: "/remote-jobs/javascript-developer",
        label: "JavaScript Developer",
      },
      {
        slug: "/remote-jobs/typescript-developer",
        label: "TypeScript Developer",
      },
      {
        slug: "/remote-jobs/frontend-developer",
        label: "Frontend Developer",
      },
      {
        slug: "/remote-jobs/fullstack-developer",
        label: "Fullstack Developer",
      },
      { slug: "/remote-jobs/software-engineer", label: "Software Engineer" },
    ],
    peopleAlsoSearchFor: [
      { slug: "/remote-jobs/ui-developer", label: "UI Developer" },
      { slug: "/remote-jobs/web-developer", label: "Web Developer" },
      { slug: "/remote-jobs/ui-ux-designer", label: "UI/UX Designer" },
      {
        slug: "/remote-jobs/accessibility-specialist",
        label: "Accessibility Specialist",
      },
    ],
  },

  "backend-engineer": {
    moreInRole: [
      { slug: "/remote-jobs/golang-developer", label: "Golang Developer" },
      { slug: "/remote-jobs/nodejs-developer", label: "Node.js Developer" },
      { slug: "/remote-jobs/python-developer", label: "Python Developer" },
      {
        slug: "/remote-jobs/backend-developer",
        label: "Backend Developer",
      },
      {
        slug: "/remote-jobs/fullstack-developer",
        label: "Fullstack Developer",
      },
      { slug: "/remote-jobs/data-engineer", label: "Data Engineer" },
      { slug: "/remote-jobs/java-developer", label: "Java Developer" },
      { slug: "/remote-jobs/software-engineer", label: "Software Engineer" },
    ],
    peopleAlsoSearchFor: [
      { slug: "/remote-jobs/devops-engineer", label: "DevOps Engineer" },
      { slug: "/remote-jobs/ruby-developer", label: "Ruby Developer" },
      { slug: "/remote-jobs/php-developer", label: "PHP Developer" },
      {
        slug: "/remote-jobs/database-administrator",
        label: "Database Administrator",
      },
    ],
  },

  "react-developer": {
    moreInRole: [
      {
        slug: "/remote-jobs/frontend-developer",
        label: "Frontend Developer",
      },
      { slug: "/remote-jobs/vue-developer", label: "Vue.js Developer" },
      { slug: "/remote-jobs/angular-developer", label: "Angular Developer" },
      {
        slug: "/remote-jobs/javascript-developer",
        label: "JavaScript Developer",
      },
      {
        slug: "/remote-jobs/fullstack-developer",
        label: "Fullstack Developer",
      },
      { slug: "/remote-jobs/ui-developer", label: "UI Developer" },
      { slug: "/remote-jobs/web-developer", label: "Web Developer" },
      {
        slug: "/remote-jobs/typescript-developer",
        label: "TypeScript Developer",
      },
    ],
    peopleAlsoSearchFor: [
      { slug: "/remote-jobs/react-native-developer", label: "React Native" },
      { slug: "/remote-jobs/nextjs-developer", label: "Next.js Developer" },
      { slug: "/remote-jobs/ui-ux-designer", label: "UI/UX Designer" },
      {
        slug: "/remote-jobs/frontend-engineer",
        label: "Frontend Engineer",
      },
    ],
  },

  "fullstack-developer": {
    moreInRole: [
      {
        slug: "/remote-jobs/backend-developer",
        label: "Backend Developer",
      },
      {
        slug: "/remote-jobs/frontend-developer",
        label: "Frontend Developer",
      },
      { slug: "/remote-jobs/software-engineer", label: "Software Engineer" },
      { slug: "/remote-jobs/react-developer", label: "React Developer" },
      { slug: "/remote-jobs/nodejs-developer", label: "Node.js Developer" },
      { slug: "/remote-jobs/python-developer", label: "Python Developer" },
      { slug: "/remote-jobs/web-developer", label: "Web Developer" },
      { slug: "/remote-jobs/java-developer", label: "Java Developer" },
    ],
    peopleAlsoSearchFor: [
      {
        slug: "/remote-jobs/fullstack-engineer",
        label: "Fullstack Engineer",
      },
      { slug: "/remote-jobs/devops-engineer", label: "DevOps Engineer" },
      {
        slug: "/remote-jobs/solutions-architect",
        label: "Solutions Architect",
      },
      { slug: "/remote-jobs/tech-lead", label: "Tech Lead" },
    ],
  },

  "frontend-developer": {
    moreInRole: [
      { slug: "/remote-jobs/react-developer", label: "React Developer" },
      { slug: "/remote-jobs/vue-developer", label: "Vue.js Developer" },
      { slug: "/remote-jobs/angular-developer", label: "Angular Developer" },
      {
        slug: "/remote-jobs/javascript-developer",
        label: "JavaScript Developer",
      },
      {
        slug: "/remote-jobs/typescript-developer",
        label: "TypeScript Developer",
      },
      { slug: "/remote-jobs/ui-developer", label: "UI Developer" },
      { slug: "/remote-jobs/web-developer", label: "Web Developer" },
      {
        slug: "/remote-jobs/fullstack-developer",
        label: "Fullstack Developer",
      },
    ],
    peopleAlsoSearchFor: [
      {
        slug: "/remote-jobs/frontend-engineer",
        label: "Frontend Engineer",
      },
      { slug: "/remote-jobs/ui-ux-designer", label: "UI/UX Designer" },
      { slug: "/remote-jobs/web-designer", label: "Web Designer" },
      {
        slug: "/remote-jobs/accessibility-specialist",
        label: "Accessibility Specialist",
      },
    ],
  },

  "devops-engineer": {
    moreInRole: [
      { slug: "/remote-jobs/sre-engineer", label: "SRE Engineer" },
      {
        slug: "/remote-jobs/cloud-engineer",
        label: "Cloud Engineer",
      },
      {
        slug: "/remote-jobs/infrastructure-engineer",
        label: "Infrastructure Engineer",
      },
      {
        slug: "/remote-jobs/platform-engineer",
        label: "Platform Engineer",
      },
      { slug: "/remote-jobs/kubernetes-engineer", label: "Kubernetes Engineer" },
      {
        slug: "/remote-jobs/backend-developer",
        label: "Backend Developer",
      },
      { slug: "/remote-jobs/security-engineer", label: "Security Engineer" },
      { slug: "/remote-jobs/systems-engineer", label: "Systems Engineer" },
    ],
    peopleAlsoSearchFor: [
      { slug: "/remote-jobs/aws-engineer", label: "AWS Engineer" },
      { slug: "/remote-jobs/azure-engineer", label: "Azure Engineer" },
      { slug: "/remote-jobs/gcp-engineer", label: "GCP Engineer" },
      {
        slug: "/remote-jobs/automation-engineer",
        label: "Automation Engineer",
      },
    ],
  },

  "data-engineer": {
    moreInRole: [
      { slug: "/remote-jobs/data-scientist", label: "Data Scientist" },
      { slug: "/remote-jobs/data-analyst", label: "Data Analyst" },
      {
        slug: "/remote-jobs/machine-learning-engineer",
        label: "Machine Learning Engineer",
      },
      {
        slug: "/remote-jobs/analytics-engineer",
        label: "Analytics Engineer",
      },
      {
        slug: "/remote-jobs/backend-developer",
        label: "Backend Developer",
      },
      { slug: "/remote-jobs/python-developer", label: "Python Developer" },
      {
        slug: "/remote-jobs/database-administrator",
        label: "Database Administrator",
      },
      { slug: "/remote-jobs/etl-developer", label: "ETL Developer" },
    ],
    peopleAlsoSearchFor: [
      { slug: "/remote-jobs/big-data-engineer", label: "Big Data Engineer" },
      {
        slug: "/remote-jobs/data-architect",
        label: "Data Architect",
      },
      { slug: "/remote-jobs/bi-developer", label: "BI Developer" },
      {
        slug: "/remote-jobs/data-platform-engineer",
        label: "Data Platform Engineer",
      },
    ],
  },

  "golang-developer": {
    moreInRole: [
      {
        slug: "/remote-jobs/backend-developer",
        label: "Backend Developer",
      },
      { slug: "/remote-jobs/python-developer", label: "Python Developer" },
      { slug: "/remote-jobs/nodejs-developer", label: "Node.js Developer" },
      { slug: "/remote-jobs/java-developer", label: "Java Developer" },
      { slug: "/remote-jobs/rust-developer", label: "Rust Developer" },
      { slug: "/remote-jobs/devops-engineer", label: "DevOps Engineer" },
      {
        slug: "/remote-jobs/cloud-engineer",
        label: "Cloud Engineer",
      },
      { slug: "/remote-jobs/systems-engineer", label: "Systems Engineer" },
    ],
    peopleAlsoSearchFor: [
      { slug: "/remote-jobs/go-engineer", label: "Go Engineer" },
      {
        slug: "/remote-jobs/microservices-developer",
        label: "Microservices Developer",
      },
      {
        slug: "/remote-jobs/distributed-systems-engineer",
        label: "Distributed Systems Engineer",
      },
      { slug: "/remote-jobs/api-developer", label: "API Developer" },
    ],
  },

  "python-developer": {
    moreInRole: [
      {
        slug: "/remote-jobs/backend-developer",
        label: "Backend Developer",
      },
      { slug: "/remote-jobs/data-engineer", label: "Data Engineer" },
      { slug: "/remote-jobs/data-scientist", label: "Data Scientist" },
      {
        slug: "/remote-jobs/machine-learning-engineer",
        label: "Machine Learning Engineer",
      },
      { slug: "/remote-jobs/django-developer", label: "Django Developer" },
      { slug: "/remote-jobs/flask-developer", label: "Flask Developer" },
      {
        slug: "/remote-jobs/fullstack-developer",
        label: "Fullstack Developer",
      },
      { slug: "/remote-jobs/automation-engineer", label: "Automation Engineer" },
    ],
    peopleAlsoSearchFor: [
      { slug: "/remote-jobs/python-engineer", label: "Python Engineer" },
      { slug: "/remote-jobs/fastapi-developer", label: "FastAPI Developer" },
      { slug: "/remote-jobs/ai-engineer", label: "AI Engineer" },
      { slug: "/remote-jobs/data-analyst", label: "Data Analyst" },
    ],
  },

  "nodejs-developer": {
    moreInRole: [
      {
        slug: "/remote-jobs/backend-developer",
        label: "Backend Developer",
      },
      {
        slug: "/remote-jobs/javascript-developer",
        label: "JavaScript Developer",
      },
      {
        slug: "/remote-jobs/typescript-developer",
        label: "TypeScript Developer",
      },
      {
        slug: "/remote-jobs/fullstack-developer",
        label: "Fullstack Developer",
      },
      { slug: "/remote-jobs/react-developer", label: "React Developer" },
      { slug: "/remote-jobs/express-developer", label: "Express.js Developer" },
      { slug: "/remote-jobs/nestjs-developer", label: "NestJS Developer" },
      { slug: "/remote-jobs/api-developer", label: "API Developer" },
    ],
    peopleAlsoSearchFor: [
      { slug: "/remote-jobs/node-engineer", label: "Node.js Engineer" },
      { slug: "/remote-jobs/nextjs-developer", label: "Next.js Developer" },
      {
        slug: "/remote-jobs/graphql-developer",
        label: "GraphQL Developer",
      },
      { slug: "/remote-jobs/serverless-developer", label: "Serverless Developer" },
    ],
  },

  "mobile-developer": {
    moreInRole: [
      { slug: "/remote-jobs/ios-developer", label: "iOS Developer" },
      { slug: "/remote-jobs/android-developer", label: "Android Developer" },
      {
        slug: "/remote-jobs/react-native-developer",
        label: "React Native Developer",
      },
      { slug: "/remote-jobs/flutter-developer", label: "Flutter Developer" },
      { slug: "/remote-jobs/swift-developer", label: "Swift Developer" },
      { slug: "/remote-jobs/kotlin-developer", label: "Kotlin Developer" },
      {
        slug: "/remote-jobs/fullstack-developer",
        label: "Fullstack Developer",
      },
      { slug: "/remote-jobs/ui-ux-designer", label: "UI/UX Designer" },
    ],
    peopleAlsoSearchFor: [
      { slug: "/remote-jobs/mobile-engineer", label: "Mobile Engineer" },
      { slug: "/remote-jobs/app-developer", label: "App Developer" },
      {
        slug: "/remote-jobs/cross-platform-developer",
        label: "Cross-Platform Developer",
      },
      {
        slug: "/remote-jobs/mobile-architect",
        label: "Mobile Architect",
      },
    ],
  },

  "qa-engineer": {
    moreInRole: [
      { slug: "/remote-jobs/sdet-engineer", label: "SDET Engineer" },
      { slug: "/remote-jobs/qa-automation-engineer", label: "QA Automation Engineer" },
      { slug: "/remote-jobs/test-engineer", label: "Test Engineer" },
      { slug: "/remote-jobs/quality-analyst", label: "Quality Analyst" },
      { slug: "/remote-jobs/software-engineer", label: "Software Engineer" },
      { slug: "/remote-jobs/performance-tester", label: "Performance Tester" },
      { slug: "/remote-jobs/security-tester", label: "Security Tester" },
      { slug: "/remote-jobs/devops-engineer", label: "DevOps Engineer" },
    ],
    peopleAlsoSearchFor: [
      { slug: "/remote-jobs/qa-lead", label: "QA Lead" },
      { slug: "/remote-jobs/test-automation-architect", label: "Test Automation Architect" },
      { slug: "/remote-jobs/quality-assurance-manager", label: "QA Manager" },
      { slug: "/remote-jobs/release-engineer", label: "Release Engineer" },
    ],
  },
};

/**
 * Extract role slug from path format "/remote-jobs/{slug}"
 */
function extractRoleSlugFromPath(path: string): string {
  return path.replace(/^\/remote-jobs\//, "");
}

/**
 * Filter links to only include canonical roles
 */
function filterCanonicalLinks(links: InternalLinkItem[]): InternalLinkItem[] {
  return links.filter((link) => {
    const roleSlug = extractRoleSlugFromPath(link.slug);
    return CANONICAL_ROLE_SLUG_SET.has(roleSlug);
  });
}

export function getInternalLinksForRole(
  slug: string
): RoleInternalLinksConfig {
  const config = roleInternalLinksConfig[slug];

  if (!config) {
    // Fallback sangat simple:
    return {
      moreInRole: [],
      peopleAlsoSearchFor: [],
    };
  }

  // Filter both arrays to only include canonical roles
  return {
    moreInRole: filterCanonicalLinks(config.moreInRole),
    peopleAlsoSearchFor: filterCanonicalLinks(config.peopleAlsoSearchFor),
  };
}
