import { ProgrammaticRoleConfig, ProgrammaticRoleSlug } from "./types";
import { getSiteUrl } from "@/lib/site";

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

    default:
      return null;
  }
}

