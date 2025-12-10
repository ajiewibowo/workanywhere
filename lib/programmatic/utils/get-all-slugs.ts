import { ProgrammaticRoleSlug } from "../types";

/**
 * Returns all programmatic role slugs.
 * This is the source of truth for all roles in the system.
 */
export function getAllProgrammaticSlugs(): ProgrammaticRoleSlug[] {
  return [
    "data-entry",
    "virtual-assistant",
    "customer-support",
    "software-engineer",
    "product-manager",
    "sales-representative",
    "marketing-specialist",
    "social-media-manager",
    "copywriter",
    "customer-success-manager",
    "react-developer",
    "frontend-developer",
    "react-native-developer",
    "backend-developer",
    "fullstack-developer",
    "nodejs-developer",
    "python-developer",
    "golang-developer",
    "mobile-developer",
    "android-developer",
    "ios-developer",
    "devops-engineer",
    "cloud-engineer",
    "site-reliability-engineer",
    "infrastructure-engineer",
    "data-engineer",
  ];
}
