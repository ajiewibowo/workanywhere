/**
 * AI Model Configuration
 * Centralized model selection based on provider and use case
 */

import type { AIProvider } from './provider';
import { getDefaultProvider } from './provider';

/**
 * Get default model for provider
 */
export function getDefaultModel(provider?: AIProvider): string {
  const p = provider || getDefaultProvider();
  
  if (p === 'deepseek') {
    return process.env.DEEPSEEK_MODEL || 'deepseek-chat';
  }
  
  return process.env.OPENAI_MODEL || 'gpt-4o-mini';
}

/**
 * Get model for specific use case
 * @param useCase - The use case (outline, draft, enrichment, rewrite, article)
 * @param provider - Optional provider override. If not provided, uses default provider.
 */
export function getModelForUseCase(
  useCase: 'outline' | 'draft' | 'enrichment' | 'rewrite' | 'article',
  provider?: AIProvider
): string {
  const p = provider || getDefaultProvider();
  
  if (useCase === 'outline') {
    return process.env.AI_ENGINE_OUTLINE || getDefaultModel(p);
  }
  
  if (useCase === 'draft') {
    return process.env.AI_ENGINE_DRAFT || process.env.AI_ENGINE_OUTLINE || getDefaultModel(p);
  }
  
  if (useCase === 'enrichment') {
    return process.env.AI_ENGINE_ENRICHMENT || getDefaultModel(p);
  }
  
  if (useCase === 'rewrite') {
    return process.env.AI_ENGINE_REWRITE || getDefaultModel(p);
  }
  
  return getDefaultModel(p);
}

