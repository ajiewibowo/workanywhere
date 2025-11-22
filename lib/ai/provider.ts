/**
 * AI Provider Abstraction Layer
 * Supports OpenAI and DeepSeek APIs with unified interface
 */

export type AIProvider = 'openai' | 'deepseek';

export interface AIProviderConfig {
  provider: AIProvider;
  apiKey: string;
  baseURL?: string;
  model?: string;
}

export interface ChatCompletionOptions {
  model: string;
  messages: Array<{ role: string; content: string }>;
  temperature?: number;
  response_format?: { type: string };
  max_tokens?: number;
}

export interface ChatCompletionResponse {
  choices: Array<{
    message: {
      content: string | null;
    };
  }>;
  usage?: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

export interface AIProviderClient {
  chat: {
    completions: {
      create(options: ChatCompletionOptions): Promise<ChatCompletionResponse>;
    };
  };
}

/**
 * Create AI provider client based on configuration
 */
export function createAIProviderClient(config: AIProviderConfig): AIProviderClient {
  const OpenAI = require('openai');
  
  if (config.provider === 'deepseek') {
    return new OpenAI({
      apiKey: config.apiKey,
      baseURL: config.baseURL || 'https://api.deepseek.com',
    });
  }
  
  // Default: OpenAI
  return new OpenAI({
    apiKey: config.apiKey,
  });
}

/**
 * Get default provider from environment
 */
export function getDefaultProvider(): AIProvider {
  return (process.env.AI_PROVIDER as AIProvider) || 'openai';
}

/**
 * Get API key for provider
 */
export function getProviderApiKey(provider: AIProvider): string {
  if (provider === 'deepseek') {
    return process.env.DEEPSEEK_API_KEY || '';
  }
  return process.env.OPENAI_API_KEY || '';
}

/**
 * Create client with environment-based configuration
 */
export function createClientFromEnv(provider?: AIProvider): AIProviderClient {
  const p = provider || getDefaultProvider();
  const apiKey = getProviderApiKey(p);
  
  if (!apiKey) {
    throw new Error(`Missing API key for provider: ${p}. Set ${p === 'deepseek' ? 'DEEPSEEK_API_KEY' : 'OPENAI_API_KEY'}`);
  }
  
  return createAIProviderClient({
    provider: p,
    apiKey,
    baseURL: p === 'deepseek' ? 'https://api.deepseek.com' : undefined,
  });
}

/**
 * Hybrid Provider Selection Configuration
 */
export interface HybridConfig {
  enabled: boolean;
  deepseekRatio: number; // 0.0 to 1.0 (e.g., 0.8 = 80%)
}

/**
 * Get hybrid configuration from environment variables
 */
export function getHybridConfig(): HybridConfig {
  const enabled = process.env.AI_HYBRID_ENABLED !== 'false'; // Default: true
  const ratio = parseFloat(process.env.AI_HYBRID_RATIO || '0.8'); // Default: 80% DeepSeek
  
  return {
    enabled,
    deepseekRatio: Math.max(0, Math.min(1, ratio)), // Clamp between 0 and 1
  };
}

/**
 * Select provider based on hybrid routing strategy
 * Returns: { provider: AIProvider, isPrimary: boolean }
 */
export function selectHybridProvider(): { provider: AIProvider; isPrimary: boolean } {
  const config = getHybridConfig();
  
  // If hybrid disabled, use default provider
  if (!config.enabled) {
    const defaultProvider = getDefaultProvider();
    return { provider: defaultProvider, isPrimary: true };
  }
  
  // Random distribution: 80% DeepSeek, 20% OpenAI
  const random = Math.random();
  const useDeepSeek = random < config.deepseekRatio;
  
  return {
    provider: useDeepSeek ? 'deepseek' : 'openai',
    isPrimary: true,
  };
}

/**
 * Get alternate provider (for fallback)
 */
export function getAlternateProvider(provider: AIProvider): AIProvider {
  return provider === 'deepseek' ? 'openai' : 'deepseek';
}

