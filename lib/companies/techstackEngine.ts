/**
 * TechStack Engine
 *
 * Analyzes company URLs (GitHub, Stackshare, job listings) to infer tech stack
 * and populate the company_tech_stack table.
 *
 * Strategy:
 * 1. Fetch public signals from discovered URLs (GitHub repos, Stackshare page, job descriptions)
 * 2. Use AI to extract tech stack categories
 * 3. Store in company_tech_stack table
 *
 * Usage:
 * ```ts
 * const techStack = await inferTechStack(companyId, discoveryResult);
 * await saveTechStack(supabase, companyId, techStack);
 * ```
 */

import type { SupabaseClient } from "@supabase/supabase-js";
import type { CompanyDiscoveryResult } from "./discoveryEngine";
import { createClientFromEnv, getDefaultProvider, type AIProvider } from "../ai/provider";
import { getModelForUseCase } from "../ai/config";

export interface TechStackResult {
  primaryTech: string[];
  frontend: string[];
  backend: string[];
  database: string[];
  infra: string[];
  devops: string[];
  dataMl: string[];
  tools: string[];
  confidence: number;
}

/**
 * Fetch public signals from company URLs for tech stack inference
 *
 * Currently supports:
 * - GitHub: Repository languages and topics
 * - Stackshare: Tech stack from public profile
 * - Job descriptions: Technologies mentioned in recent job postings
 *
 * Future expansion:
 * - Crunchbase: Funding/investor data (not tech stack related)
 * - LinkedIn: Company size/industry metadata
 */
async function fetchPublicSignals(
  discovery: CompanyDiscoveryResult,
  supabase?: SupabaseClient,
  companyId?: string
): Promise<{
  github: string | null;
  stackshare: string | null;
  jobDescriptions: string[];
}> {
  const signals = {
    github: null as string | null,
    stackshare: null as string | null,
    jobDescriptions: [] as string[],
  };

  // GitHub: Fetch repository languages via GitHub API (if available)
  // For MVP, we'll skip GitHub API calls to avoid rate limits
  // In production, you might want to:
  // 1. Extract org name from discovery.github
  // 2. Call GitHub API /orgs/{org}/repos to get repo languages
  // 3. Aggregate languages across repos
  if (discovery.github) {
    console.log(`[techstack] GitHub URL found: ${discovery.github} (API fetch not implemented yet)`);
  }

  // Stackshare: Fetch tech stack via web scraping or Stackshare API
  // For MVP, we'll skip Stackshare scraping
  // In production, you might want to scrape the public Stackshare page
  if (discovery.stackshare) {
    console.log(
      `[techstack] Stackshare URL found: ${discovery.stackshare} (scraping not implemented yet)`
    );
  }

  // Job descriptions: Fetch recent job descriptions from Supabase
  if (supabase && companyId) {
    try {
      const { data: jobs, error } = await supabase
        .from("jobs")
        .select("description")
        .eq("company_id", companyId)
        .not("description", "is", null)
        .order("created_at", { ascending: false })
        .limit(10);

      if (error) {
        console.warn(`[techstack] Failed to fetch job descriptions: ${error.message}`);
      } else if (jobs && jobs.length > 0) {
        signals.jobDescriptions = jobs
          .map((j) => j.description)
          .filter((d): d is string => !!d && d.trim().length > 100);

        console.log(`[techstack] Fetched ${signals.jobDescriptions.length} job descriptions`);
      }
    } catch (err) {
      console.warn(`[techstack] Error fetching job descriptions:`, err);
    }
  }

  return signals;
}

/**
 * Build AI prompt for tech stack inference
 */
function buildTechStackPrompt(
  companyName: string,
  signals: {
    github: string | null;
    stackshare: string | null;
    jobDescriptions: string[];
  }
): string {
  const jobSummary =
    signals.jobDescriptions.length > 0
      ? signals.jobDescriptions.slice(0, 5).join("\n\n---\n\n")
      : "No job descriptions available.";

  return `
You are analyzing the tech stack for a company called "${companyName}".

Given the following public signals:

**GitHub Organization:**
${signals.github || "Not available"}

**Stackshare Profile:**
${signals.stackshare || "Not available"}

**Recent Job Descriptions (sample):**
${jobSummary}

**Your task:**
Infer the company's tech stack by analyzing job descriptions and any available URLs.
Return a JSON object with the following categories:

{
  "primaryTech": string[],      // Main programming languages (e.g. ["TypeScript", "Python", "Go"])
  "frontend": string[],          // Frontend frameworks/libraries (e.g. ["React", "Next.js", "Vue"])
  "backend": string[],           // Backend frameworks (e.g. ["Node.js", "Django", "Rails"])
  "database": string[],          // Databases (e.g. ["PostgreSQL", "MongoDB", "Redis"])
  "infra": string[],             // Infrastructure (e.g. ["AWS", "GCP", "Kubernetes"])
  "devops": string[],            // DevOps tools (e.g. ["Docker", "GitHub Actions", "Terraform"])
  "dataMl": string[],            // Data & ML (e.g. ["PyTorch", "TensorFlow", "Spark"])
  "tools": string[],             // Other tools (e.g. ["Figma", "Jira", "Slack"])
  "confidence": number           // Confidence score (0.0 to 1.0)
}

**Rules:**
1. Only include technologies explicitly mentioned or strongly implied
2. Use standard/canonical names (e.g. "React" not "ReactJS", "PostgreSQL" not "Postgres")
3. Limit each category to 3-8 items (prioritize most important)
4. If a category has no clear signals, return an empty array
5. Set confidence based on signal quality:
   - 0.8-1.0: Multiple job descriptions with clear tech mentions
   - 0.5-0.7: Limited job descriptions or vague mentions
   - 0.0-0.4: No clear signals, mostly guessing
6. Return ONLY valid JSON, no additional text or formatting

Example output:
{
  "primaryTech": ["TypeScript", "Python"],
  "frontend": ["React", "Next.js"],
  "backend": ["Node.js", "FastAPI"],
  "database": ["PostgreSQL", "Redis"],
  "infra": ["AWS", "Vercel"],
  "devops": ["Docker", "GitHub Actions"],
  "dataMl": [],
  "tools": ["Figma", "Linear"],
  "confidence": 0.75
}
`.trim();
}

/**
 * Infer tech stack using AI (OpenAI/DeepSeek)
 */
async function inferTechStackViaAI(
  companyName: string,
  signals: {
    github: string | null;
    stackshare: string | null;
    jobDescriptions: string[];
  }
): Promise<TechStackResult | null> {
  const provider: AIProvider = getDefaultProvider();
  const model = getModelForUseCase("enrichment", provider);

  const prompt = buildTechStackPrompt(companyName, signals);

  try {
    const client = createClientFromEnv(provider);

    const response = await (client as any).chat.completions.create({
      model,
      messages: [
        {
          role: "system",
          content:
            "You are a helpful assistant that returns only valid JSON without any additional text or formatting.",
        },
        {
          role: "user",
          content: prompt,
        },
      ],
      response_format: { type: "json_object" },
      temperature: 0.4,
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      console.warn(`[techstack] AI returned empty response for ${companyName}`);
      return null;
    }

    const parsed = JSON.parse(content) as TechStackResult;

    console.log(`[techstack] AI inferred tech stack for ${companyName}:`);
    console.log(`  Primary: ${parsed.primaryTech.join(", ") || "none"}`);
    console.log(`  Frontend: ${parsed.frontend.join(", ") || "none"}`);
    console.log(`  Backend: ${parsed.backend.join(", ") || "none"}`);
    console.log(`  Database: ${parsed.database.join(", ") || "none"}`);
    console.log(`  Confidence: ${parsed.confidence}`);

    return parsed;
  } catch (err) {
    console.error(`[techstack] AI inference failed for ${companyName}:`, err);
    return null;
  }
}

/**
 * Full pipeline: discover → fetch signals → infer tech stack
 */
export async function inferTechStack(
  companyId: string,
  companyName: string,
  discovery: CompanyDiscoveryResult,
  supabase?: SupabaseClient
): Promise<TechStackResult | null> {
  console.log(`\n[techstack] Starting tech stack inference for: ${companyName}`);

  // Step 1: Fetch public signals
  const signals = await fetchPublicSignals(discovery, supabase, companyId);

  // Step 2: Check if we have any useful signals
  const hasSignals =
    signals.github ||
    signals.stackshare ||
    signals.jobDescriptions.length > 0;

  if (!hasSignals) {
    console.log(`[techstack] No signals available for ${companyName} - skipping AI inference`);
    return null;
  }

  // Step 3: Infer tech stack via AI
  const techStack = await inferTechStackViaAI(companyName, signals);

  return techStack;
}

/**
 * Save tech stack to Supabase company_tech_stack table
 */
export async function saveTechStack(
  supabase: SupabaseClient,
  companyId: string,
  techStack: TechStackResult
): Promise<{ success: boolean; error?: string }> {
  try {
    const { error } = await supabase
      .from("company_tech_stack")
      .upsert(
        {
          company_id: companyId,
          primary_tech: techStack.primaryTech,
          frontend: techStack.frontend,
          backend: techStack.backend,
          database: techStack.database,
          infra: techStack.infra,
          devops: techStack.devops,
          data_ml: techStack.dataMl,
          tools: techStack.tools,
          confidence: techStack.confidence,
          updated_at: new Date().toISOString(),
        },
        {
          onConflict: "company_id",
        }
      );

    if (error) {
      console.error(`[techstack] Failed to save tech stack for company ${companyId}:`, error.message);
      return { success: false, error: error.message };
    }

    console.log(`[techstack] ✅ Tech stack saved for company ${companyId}`);
    return { success: true };
  } catch (err) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    console.error(`[techstack] Error saving tech stack:`, errorMsg);
    return { success: false, error: errorMsg };
  }
}
