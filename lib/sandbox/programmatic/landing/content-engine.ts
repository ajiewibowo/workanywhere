/**
 * Content Engine v1 (Phase 3B - Sandbox)
 * 
 * Generates landing page content from landing definitions.
 * Stub-first implementation with AI integration points ready for later phases.
 */

import type { LandingDefinition } from "./types";
import type {
  LandingContent,
  LandingContentSection,
  LandingFAQItem,
} from "./content-types";
import {
  computeLandingContentHash,
  estimateLandingContentQuality,
  decideLandingTier,
} from "./quality";

/**
 * Options for content generation
 */
export interface GenerateLandingContentOptions {
  jobCount?: number;
  popularityScore?: number;
  forceMode?: "full" | "medium" | "safe";
  preferStub?: boolean; // If true, skip AI even if available
}

/**
 * AI integration flag - set to false for Phase 3B stub mode
 * TODO: Enable AI integration in later phases
 */
const USE_AI = false;

/**
 * Build stub intro text from landing definition
 */
function buildStubIntro(def: LandingDefinition): string {
  const typeLabels: Record<LandingDefinition["type"], string> = {
    role: "role",
    skill: "skill",
    stack: "technology stack",
    industry: "industry",
    seniority: "seniority level",
  };

  const typeLabel = typeLabels[def.type] || def.type;
  const primaryKeyword = def.keywords[0] || def.title.toLowerCase();

  return `Discover remote ${primaryKeyword} opportunities. ${def.description} Explore top companies hiring for ${typeLabel} positions and find your next remote role.`;
}

/**
 * Build stub sections from landing definition
 */
function buildStubSections(def: LandingDefinition): LandingContentSection[] {
  const sections: LandingContentSection[] = [];

  // Section 1: Overview
  sections.push({
    id: "overview",
    title: `About ${def.title}`,
    body: `${def.description} This page aggregates remote opportunities for professionals specializing in ${def.type === "role" ? "this role" : def.type === "skill" ? "this skill" : "this area"}. Whether you're looking for full-time positions, contract work, or freelance opportunities, you'll find curated listings from companies worldwide.`,
  });

  // Section 2: What to Expect
  if (def.filters.skills && def.filters.skills.length > 0) {
    sections.push({
      id: "expectations",
      title: "What to Expect",
      body: `Remote ${def.type === "role" ? "roles" : "positions"} in this category typically require expertise in ${def.filters.skills.slice(0, 3).join(", ")}${def.filters.skills.length > 3 ? ", and more" : ""}. Companies are looking for professionals who can work independently, communicate effectively across time zones, and deliver high-quality results in a distributed environment.`,
    });
  }

  // Section 3: Benefits
  sections.push({
    id: "benefits",
    title: "Benefits of Remote Work",
    body: `Working remotely offers flexibility, work-life balance, and the opportunity to collaborate with teams from around the world. Many remote ${def.type === "role" ? "positions" : "opportunities"} offer competitive compensation, comprehensive benefits, and the chance to work on innovative projects regardless of your location.`,
  });

  // Section 4: How to Apply (if we have filters)
  if (def.filters.roles || def.filters.skills) {
    sections.push({
      id: "apply",
      title: "How to Find Opportunities",
      body: `Browse the listings below to find ${def.type === "role" ? "remote roles" : "opportunities"} that match your skills and experience. Use the filters to narrow down results by location, level, or specific requirements. Each listing includes details about the role, company, and application process.`,
    });
  }

  return sections;
}

/**
 * Build stub FAQs from landing definition
 */
function buildStubFaq(def: LandingDefinition): LandingFAQItem[] {
  const faqs: LandingFAQItem[] = [];

  // FAQ 1: What is this?
  faqs.push({
    question: `What are remote ${def.type === "role" ? def.title.toLowerCase() : `${def.type} opportunities`}?`,
    answer: `Remote ${def.type === "role" ? "positions" : "opportunities"} allow you to work from anywhere, typically with flexible hours and distributed teams. These roles focus on ${def.type === "role" ? "specific job functions" : def.type === "skill" ? "particular technical skills" : "specific areas"} and offer the freedom to work from home or any location of your choice.`,
  });

  // FAQ 2: Requirements
  if (def.filters.skills && def.filters.skills.length > 0) {
    faqs.push({
      question: `What skills are typically required?`,
      answer: `Common requirements include ${def.filters.skills.slice(0, 3).join(", ")}${def.filters.skills.length > 3 ? `, and other related skills` : ""}. Experience levels vary, but most positions look for professionals who can demonstrate proficiency in these areas and work effectively in a remote environment.`,
    });
  }

  // FAQ 3: Salary/Compensation
  faqs.push({
    question: `What is the typical compensation for remote ${def.type === "role" ? "roles" : "positions"}?`,
    answer: `Compensation varies based on experience, location, company size, and specific role requirements. Many remote positions offer competitive salaries, equity options, and comprehensive benefits packages. Research individual listings for specific compensation details.`,
  });

  // FAQ 4: Time zones
  faqs.push({
    question: `Do I need to work in a specific time zone?`,
    answer: `Time zone requirements depend on the company and role. Some positions require overlap with specific time zones for collaboration, while others offer complete flexibility. Check individual job listings for time zone expectations.`,
  });

  // FAQ 5: Application process
  faqs.push({
    question: `How do I apply for remote ${def.type === "role" ? "positions" : "opportunities"}?`,
    answer: `Click on any listing below to view full details and application instructions. Most companies accept applications through their website or job boards. Prepare a tailored resume and cover letter highlighting your relevant experience and remote work capabilities.`,
  });

  return faqs;
}

/**
 * Attempt to generate intro using AI (stub for Phase 3B)
 * TODO: Integrate with AI helper in later phases
 */
async function maybeGenerateIntroWithAI(
  def: LandingDefinition
): Promise<string> {
  if (!USE_AI) {
    return buildStubIntro(def);
  }

  // TODO: Integrate with lib/ai/withUsage or similar helper
  // Example:
  // const result = await withHybridUsage(async (client) => {
  //   return await client.chat.completions.create({
  //     model: getModelForUseCase('article'),
  //     messages: [
  //       { role: 'system', content: 'Generate a compelling intro for a landing page...' },
  //       { role: 'user', content: `Generate intro for: ${def.title} - ${def.description}` }
  //     ],
  //   });
  // });
  // if (result.ok && result.data) {
  //   return extractText(result.data);
  // }
  // return buildStubIntro(def); // Fallback

  return buildStubIntro(def);
}

/**
 * Attempt to generate sections using AI (stub for Phase 3B)
 * TODO: Integrate with AI helper in later phases
 */
async function maybeGenerateSectionsWithAI(
  def: LandingDefinition
): Promise<LandingContentSection[]> {
  if (!USE_AI) {
    return buildStubSections(def);
  }

  // TODO: Similar AI integration as maybeGenerateIntroWithAI
  return buildStubSections(def);
}

/**
 * Attempt to generate FAQs using AI (stub for Phase 3B)
 * TODO: Integrate with AI helper in later phases
 */
async function maybeGenerateFaqWithAI(
  def: LandingDefinition
): Promise<LandingFAQItem[]> {
  if (!USE_AI) {
    return buildStubFaq(def);
  }

  // TODO: Similar AI integration as maybeGenerateIntroWithAI
  return buildStubFaq(def);
}

/**
 * Generate landing page content from a landing definition
 * 
 * This is the main entry point for Content Engine v1.
 * It produces a complete LandingContent object with all metadata.
 * 
 * @param definition - Landing definition to generate content for
 * @param options - Optional generation parameters
 * @returns Complete landing content object
 */
export async function generateLandingContent(
  definition: LandingDefinition,
  options?: GenerateLandingContentOptions
): Promise<LandingContent> {
  const preferStub = options?.preferStub ?? true; // Default to stub for Phase 3B
  const useAI = USE_AI && !preferStub;

  // Step 1: Build base content (stub or AI)
  let intro: string;
  let sections: LandingContentSection[];
  let faqs: LandingFAQItem[];
  let source: "stub" | "ai" | "mixed" = "stub";

  if (useAI) {
    // Try AI generation (for future phases)
    intro = await maybeGenerateIntroWithAI(definition);
    sections = await maybeGenerateSectionsWithAI(definition);
    faqs = await maybeGenerateFaqWithAI(definition);
    source = "ai"; // In Phase 3B, this won't execute, but structure is ready
  } else {
    // Use stub content (Phase 3B default)
    intro = buildStubIntro(definition);
    sections = buildStubSections(definition);
    faqs = buildStubFaq(definition);
    source = "stub";
  }

  // Step 2: Compute quality score
  const qualityScore = estimateLandingContentQuality({
    intro,
    sections,
    faqs,
    jobCount: options?.jobCount,
    popularityScore: options?.popularityScore,
  });

  // Step 3: Decide tier based on quality
  const tier = decideLandingTier(qualityScore);

  // Step 4: Compute content hash
  const hash = computeLandingContentHash({
    slug: definition.slug,
    intro,
    sections,
    faqs,
  });

  // Step 5: Determine mode (use definition's mode or override)
  const mode = options?.forceMode || definition.ai.mode;

  // Step 6: Build and return complete LandingContent
  return {
    slug: definition.slug,
    intro,
    sections,
    faqs,
    tier,
    mode,
    qualityScore,
    hash,
    generatedAt: new Date().toISOString(),
    source,
  };
}

