/**
 * Embedding Generator v1 (Phase 3C - Sandbox)
 * 
 * Generates embedding vectors from SemanticContext using OpenAI API.
 * Stores results in vectors.json for later use.
 */

import OpenAI from "openai";
import { listAllSemanticContexts } from "../semantic/resolver";
import type { SemanticContext } from "../semantic/types";
import { readFileSync, writeFileSync, existsSync } from "fs";
import { join } from "path";

/**
 * Structure for stored embedding vectors
 */
export interface EmbeddingVector {
  slug: string;
  vector: number[];
  generatedAt: string;
}

export interface EmbeddingVectors {
  [slug: string]: EmbeddingVector;
}

/**
 * Gets OpenAI client instance (lazy initialization)
 * Returns null if API key is not configured
 */
function getOpenAIClient(): OpenAI | null {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return null;
  }
  return new OpenAI({ apiKey });
}

/**
 * Build embedding prompt text from SemanticContext
 * Format: Role: {title}\nSkills: {skills}\nKeywords: {keywords}\nRoles: {roles}
 */
function buildEmbeddingPrompt(ctx: SemanticContext): string {
  const parts: string[] = [];
  
  parts.push(`Role: ${ctx.title}`);
  
  if (ctx.skills.length > 0) {
    parts.push(`Skills: ${ctx.skills.join(", ")}`);
  }
  
  if (ctx.keywords.length > 0) {
    parts.push(`Keywords: ${ctx.keywords.join(", ")}`);
  }
  
  if (ctx.roles.length > 0) {
    parts.push(`Roles: ${ctx.roles.join(", ")}`);
  }
  
  return parts.join("\n");
}

/**
 * Generate embedding vector for a single SemanticContext
 * Returns empty array on error
 */
async function generateEmbeddingForContext(
  ctx: SemanticContext
): Promise<number[]> {
  try {
    const client = getOpenAIClient();
    if (!client) {
      console.warn(
        "[generateEmbeddingForContext] OPENAI_API_KEY not configured, skipping embedding"
      );
      return [];
    }

    const prompt = buildEmbeddingPrompt(ctx);
    
    const response = await client.embeddings.create({
      model: "text-embedding-3-small",
      input: prompt,
    });

    return response.data[0]?.embedding ?? [];
  } catch (error) {
    console.error(
      `[generateEmbeddingForContext] Error embedding ${ctx.slug}:`,
      error
    );
    return [];
  }
}

/**
 * Get path to vectors.json file
 */
function getVectorsFilePath(): string {
  return join(process.cwd(), "lib/sandbox/programmatic/embeddings/vectors.json");
}

/**
 * Load existing vectors from JSON file
 */
export function loadVectors(): EmbeddingVectors {
  const filePath = getVectorsFilePath();
  
  if (!existsSync(filePath)) {
    return {};
  }

  try {
    const content = readFileSync(filePath, "utf-8");
    return JSON.parse(content) as EmbeddingVectors;
  } catch (error) {
    console.error("[loadVectors] Error loading vectors:", error);
    return {};
  }
}

/**
 * Save vectors to JSON file
 */
export function saveVectors(vectors: EmbeddingVectors): void {
  const filePath = getVectorsFilePath();
  
  try {
    writeFileSync(filePath, JSON.stringify(vectors, null, 2), "utf-8");
  } catch (error) {
    console.error("[saveVectors] Error saving vectors:", error);
    throw error;
  }
}

/**
 * Generate embeddings for all SemanticContext roles
 * Optionally filter to specific slugs or limit count
 */
export async function generateEmbeddings(options?: {
  slugs?: string[];
  limit?: number;
}): Promise<EmbeddingVectors> {
  const allContexts = listAllSemanticContexts();
  
  // Filter contexts if slugs provided
  let contextsToProcess = options?.slugs
    ? allContexts.filter((ctx) => options.slugs!.includes(ctx.slug))
    : allContexts;
  
  // Apply limit if provided
  if (options?.limit) {
    contextsToProcess = contextsToProcess.slice(0, options.limit);
  }

  // Load existing vectors
  const existingVectors = loadVectors();
  const newVectors: EmbeddingVectors = { ...existingVectors };

  console.log(
    `[generateEmbeddings] Generating embeddings for ${contextsToProcess.length} roles...`
  );

  // Generate embeddings for each context
  for (const ctx of contextsToProcess) {
    // Skip if already exists (unless regenerating)
    if (existingVectors[ctx.slug] && existingVectors[ctx.slug].vector.length > 0) {
      console.log(`[generateEmbeddings] Skipping ${ctx.slug} (already exists)`);
      continue;
    }

    console.log(`[generateEmbeddings] Generating embedding for ${ctx.slug}...`);
    const vector = await generateEmbeddingForContext(ctx);

    if (vector.length > 0) {
      newVectors[ctx.slug] = {
        slug: ctx.slug,
        vector,
        generatedAt: new Date().toISOString(),
      };
    } else {
      console.warn(`[generateEmbeddings] Failed to generate embedding for ${ctx.slug}`);
    }

    // Small delay to avoid rate limiting
    await new Promise((resolve) => setTimeout(resolve, 100));
  }

  // Save all vectors
  saveVectors(newVectors);

  console.log(
    `[generateEmbeddings] Completed. Total vectors: ${Object.keys(newVectors).length}`
  );

  return newVectors;
}

/**
 * Get embedding vector for a specific slug
 * Returns null if not found
 */
export function getEmbeddingVector(slug: string): EmbeddingVector | null {
  const vectors = loadVectors();
  return vectors[slug] || null;
}

/**
 * Get all embedding vectors
 */
export function getAllEmbeddingVectors(): EmbeddingVectors {
  return loadVectors();
}

