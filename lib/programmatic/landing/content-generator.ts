/**
 * Content Generator (AI Content Engine v2)
 * 
 * Generates landing content using either stub or real GPT-4o-mini AI.
 * 
 * This module provides the interface for generating landing content via AI,
 * with support for both stub (deterministic) and real AI generation.
 */

// TODO: Move LandingDefinition to a shared location (lib/programmatic/landing/types.ts)
// For now, importing from sandbox with clear note that this is BE-only usage
import type { LandingDefinition } from "@/lib/sandbox/programmatic/landing/types";
import type {
  LandingContentSection,
  LandingFAQItem,
} from "./content-types";
import OpenAI from "openai";

/**
 * Result of AI content generation
 */
export interface GenerateContentResult {
  intro: string;
  sections: LandingContentSection[];
  faqs: LandingFAQItem[];
  model: string;
  tokensInput: number;
  tokensOutput: number;
}

/**
 * Generate stub intro text from landing definition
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
 * Generate stub sections from landing definition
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

  return sections;
}

/**
 * Generate stub FAQs from landing definition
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

  return faqs;
}

/**
 * Generate stub landing content (deterministic)
 * 
 * Generates deterministic content based on the landing definition.
 * Used as fallback or when AI mode is disabled.
 * 
 * @param def - Landing definition to generate content for
 * @returns Generated content result with metadata
 */
export async function generateStubContent(
  def: LandingDefinition
): Promise<GenerateContentResult> {
  // Generate stub content deterministically
  const intro = buildStubIntro(def);
  const sections = buildStubSections(def);
  const faqs = buildStubFaq(def);

  return {
    intro,
    sections,
    faqs,
    model: "stub-gpt-4o-mini",
    tokensInput: 0,
    tokensOutput: 0,
  };
}

/**
 * Generate landing content using GPT-4o-mini
 * 
 * Calls OpenAI API to generate content based on the landing definition.
 * Falls back to stub generator on error.
 * 
 * @param def - Landing definition to generate content for
 * @returns Generated content result with metadata
 */
async function generateContentWithGPT4oMini(
  def: LandingDefinition
): Promise<GenerateContentResult> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error("OPENAI_API_KEY environment variable is not set");
  }

  const client = new OpenAI({
    apiKey,
  });

  // Build system prompt explaining the expected JSON schema
  const systemPrompt = `You are a content writer for a remote job board. Generate landing page content in JSON format.

Return ONLY valid JSON (no markdown, no explanation, no code blocks). The JSON must have this exact structure:

{
  "intro": "A brief introduction paragraph (2-3 sentences)",
  "sections": [
    { "id": "overview", "title": "Section title", "body": "Section body text" },
    { "id": "expectations", "title": "Section title", "body": "Section body text" },
    { "id": "benefits", "title": "Section title", "body": "Section body text" }
  ],
  "faqs": [
    { "question": "FAQ question", "answer": "FAQ answer" },
    { "question": "FAQ question", "answer": "FAQ answer" },
    { "question": "FAQ question", "answer": "FAQ answer" },
    { "question": "FAQ question", "answer": "FAQ answer" }
  ]
}

Requirements:
- Generate 3 sections: overview, expectations, benefits
- Generate 4 FAQs
- Content should be professional, informative, and focused on remote work opportunities
- Keep intro to 2-3 sentences
- Each section body should be 2-4 sentences
- Each FAQ answer should be 2-3 sentences`;

  // Build user prompt with landing definition details
  const userPrompt = `Generate landing page content for:

Title: ${def.title}
Type: ${def.type}
Description: ${def.description}
Keywords: ${def.keywords.join(", ")}
${def.filters.skills && def.filters.skills.length > 0 ? `Required Skills: ${def.filters.skills.join(", ")}` : ""}
${def.filters.roles && def.filters.roles.length > 0 ? `Related Roles: ${def.filters.roles.join(", ")}` : ""}

Focus the content on remote ${def.type === "role" ? "job opportunities" : def.type === "skill" ? "positions requiring this skill" : "opportunities"} in this area.`;

  try {
    const completion = await client.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: systemPrompt,
        },
        {
          role: "user",
          content: userPrompt,
        },
      ],
      temperature: 0.6,
      max_tokens: 900,
    });

    const content = completion.choices[0]?.message?.content;
    if (!content) {
      throw new Error("No content in OpenAI response");
    }

    // Parse JSON response
    let parsed: {
      intro: string;
      sections: Array<{ id: string; title: string; body: string }>;
      faqs: Array<{ question: string; answer: string }>;
    };

    try {
      // Try to parse JSON, handling potential markdown code blocks
      const cleanedContent = content.trim().replace(/^```json\s*/, "").replace(/^```\s*/, "").replace(/\s*```$/, "").trim();
      parsed = JSON.parse(cleanedContent);
    } catch (parseError) {
      console.error("[AI-CONTENT] Failed to parse JSON response:", parseError);
      console.error("[AI-CONTENT] Raw response:", content);
      throw new Error(`Invalid JSON response: ${parseError instanceof Error ? parseError.message : String(parseError)}`);
    }

    // Validate structure
    if (!parsed.intro || !Array.isArray(parsed.sections) || !Array.isArray(parsed.faqs)) {
      throw new Error("Invalid JSON structure: missing intro, sections, or faqs");
    }

    // Extract token usage
    const tokensInput = completion.usage?.prompt_tokens ?? 0;
    const tokensOutput = completion.usage?.completion_tokens ?? 0;

    return {
      intro: parsed.intro,
      sections: parsed.sections.map((s) => ({
        id: s.id,
        title: s.title,
        body: s.body,
      })),
      faqs: parsed.faqs.map((f) => ({
        question: f.question,
        answer: f.answer,
      })),
      model: "gpt-4o-mini",
      tokensInput,
      tokensOutput,
    };
  } catch (error) {
    console.error("[AI-CONTENT] GPT-4o-mini generation error:", error);
    throw error;
  }
}

/**
 * Generate landing content based on mode
 * 
 * Routes to either stub or real AI generation based on the mode parameter.
 * Falls back to stub on AI generation errors.
 * 
 * @param def - Landing definition to generate content for
 * @param mode - Generation mode: "stub" or "ai"
 * @returns Generated content result with metadata
 */
export async function generateLandingContent(
  def: LandingDefinition,
  mode: "stub" | "ai"
): Promise<GenerateContentResult> {
  if (mode === "stub") {
    return generateStubContent(def);
  }

  // mode === "ai"
  try {
    return await generateContentWithGPT4oMini(def);
  } catch (error) {
    console.error("[AI-CONTENT] GPT-4o-mini generation failed, falling back to stub:", error);
    return generateStubContent(def);
  }
}

