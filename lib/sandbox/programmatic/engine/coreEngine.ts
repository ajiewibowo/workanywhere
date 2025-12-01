import type { ProgrammaticPageConfig } from "../types";
import { getRoleBaseConfig } from "../mappers/roleConfigMapper";
import { buildRoleKeywords } from "../helpers/keywordHelpers";
import { toTitleCase } from "../helpers/stringHelpers";
import { getRoleSections } from "../content/roleCopy";
import {
  getProgrammaticSlugForRole,
  getProgrammaticPathForRole,
  getProgrammaticCanonicalUrlForRole,
} from "../helpers/urlHelpers";
import { buildProgrammaticStructuredData } from "../helpers/structuredDataHelpers";
import { getRoleStats } from "../content/roleStats";

/**
 * Brand name untuk programmatic SEO pages
 */
const PROGRAMMATIC_BRAND_NAME = "WorkAnywhere.pro";

/**
 * Core engine untuk generate page config berdasarkan role
 * Menggunakan mock data dari roleConfigMapper dan helpers
 */
export function generatePageConfig(role: string): ProgrammaticPageConfig | null {
  const baseConfig = getRoleBaseConfig(role);
  
  if (!baseConfig) {
    return null;
  }

  const roleTitleCase = toTitleCase(baseConfig.role);
  const keywords = baseConfig.keywords && baseConfig.keywords.length > 0 
    ? baseConfig.keywords 
    : buildRoleKeywords(baseConfig.role);
  const sections = getRoleSections(baseConfig.role);
  const slug = getProgrammaticSlugForRole(baseConfig.role);
  const path = getProgrammaticPathForRole(baseConfig.role);
  const canonicalUrl = getProgrammaticCanonicalUrlForRole(baseConfig.role);
  const stats = getRoleStats(baseConfig.role);

  const baseConfigData: ProgrammaticPageConfig = {
    role: baseConfig.role,
    title: `${roleTitleCase} Remote Jobs - ${PROGRAMMATIC_BRAND_NAME}`,
    description: `Find the best remote ${baseConfig.role} jobs. Work from anywhere with top companies hiring ${baseConfig.role} professionals.`,
    h1: `Remote ${roleTitleCase} Jobs`,
    intro: `Discover remote ${baseConfig.role} opportunities from companies worldwide. Browse the latest ${baseConfig.role} positions and find your perfect work-from-home role.`,
    keywords,
    sections,
    slug,
    path,
    canonicalUrl,
    stats,
  };

  const structuredData = buildProgrammaticStructuredData(baseConfigData);

  const config: ProgrammaticPageConfig = {
    ...baseConfigData,
    structuredData,
  };

  return config;
}

