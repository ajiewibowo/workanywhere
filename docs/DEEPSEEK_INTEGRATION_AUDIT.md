# DeepSeek API Integration Audit Report

**Date:** 2025-01-XX  
**Purpose:** Audit OpenAI usage patterns and provide recommendations for DeepSeek API integration

---

## 📊 Executive Summary

Codebase menggunakan OpenAI secara ekstensif untuk:
- **Job Enrichment** (scripts/enrich-jobs.ts)
- **Company Enrichment** (scripts/enrich-companies.ts)
- **AI Article Generation** (lib/ai/generateArticle.ts)
- **Readability Rewriting** (lib/ai/readabilityRewrite.ts)
- **Article Outlines & Drafts** (app/api/cron/ai-*)

**Total Files dengan OpenAI:** 10+ files  
**Model Default:** `gpt-4o-mini`  
**API Key Management:** `OPENAI_API_KEY` environment variable

---

## 1️⃣ OpenAI Usage Patterns

### 1.1 Package Imports

**Files yang import OpenAI:**
- `lib/ai/withUsage.ts` - Core wrapper untuk OpenAI client
- `lib/ai/generateArticle.ts` - Article generation
- `lib/ai/readabilityRewrite.ts` - Readability improvements
- `scripts/enrich-jobs.ts` - Job enrichment script
- `scripts/enrich-companies.ts` - Company enrichment script
- `app/api/cron/ai-outline/route.ts` - Outline generation API
- `app/api/cron/ai-outline-all/route.ts` - Batch outline API
- `app/api/cron/ai-draft/route.ts` - Draft generation API
- `app/api/cron/ai-draft-all/route.ts` - Batch draft API

**Pattern yang digunakan:**
```typescript
import OpenAI from "openai";
const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY! });
```

### 1.2 ChatCompletion.create() Usage

**Semua file menggunakan pattern yang sama:**
```typescript
const response = await openai.chat.completions.create({
  model: "gpt-4o-mini",
  messages: [...],
  temperature: 0.7,
  response_format: { type: "json_object" }, // untuk beberapa use cases
});
```

**Total occurrences:** ~15+ calls di berbagai files

### 1.3 Model Configuration

**Hardcoded models:**
- `scripts/enrich-jobs.ts`: `const model = "gpt-4o-mini"`
- `scripts/enrich-companies.ts`: `const model = "gpt-4o-mini"`
- `lib/ai/readabilityRewrite.ts`: `model: "gpt-4o-mini"`
- `lib/ai/generateArticle.ts`: `model: "gpt-4o-mini"` (2x)

**Environment-based models:**
- `app/api/cron/ai-outline/route.ts`: `process.env.AI_ENGINE_OUTLINE || process.env.AI_ENGINE_TOPICS || "gpt-4o-mini"`
- `app/api/cron/ai-draft/route.ts`: `process.env.AI_ENGINE_DRAFT || process.env.AI_ENGINE_OUTLINE || "gpt-4o-mini"`
- `app/api/cron/ai-outline-all/route.ts`: `process.env.AI_ENGINE_OUTLINE || process.env.AI_ENGINE_TOPICS || "gpt-4o-mini"`
- `app/api/cron/ai-draft-all/route.ts`: `process.env.AI_ENGINE_DRAFT || process.env.AI_ENGINE_OUTLINE || "gpt-4o-mini"`

### 1.4 API Key Management

**Current pattern:**
```typescript
const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY! });
```

**Environment variables:**
- `OPENAI_API_KEY` - Required di semua scripts
- `AI_ENGINE_OUTLINE` - Optional, untuk outline generation
- `AI_ENGINE_DRAFT` - Optional, untuk draft generation
- `AI_ENGINE_TOPICS` - Optional, fallback untuk topics

**Validation:**
- `scripts/enrich-jobs.ts`: Validates `OPENAI_API_KEY` exists
- `scripts/enrich-companies.ts`: Validates `OPENAI_API_KEY` exists
- `scripts/health.ts`: Checks for `OPENAI_API_KEY`
- `app/api/cron/health/route.ts`: Checks for `OPENAI_API_KEY`

---

## 2️⃣ Prioritized Files

### 🔴 Priority 1: Core AI Infrastructure

#### `lib/ai/withUsage.ts`
**Purpose:** Core wrapper untuk OpenAI dengan token usage tracking  
**Impact:** HIGH - Semua AI operations bergantung pada ini  
**Changes Needed:**
- Abstract OpenAI client ke provider interface
- Support multiple providers (OpenAI, DeepSeek)
- Maintain backward compatibility

#### `lib/ai/cost.ts`
**Purpose:** Cost calculation untuk OpenAI pricing  
**Impact:** HIGH - Cost tracking bergantung pada ini  
**Changes Needed:**
- Add DeepSeek pricing constants
- Provider-aware cost calculation
- Environment-based pricing selection

### 🟡 Priority 2: Job & Company Enrichment

#### `scripts/enrich-jobs.ts`
**Purpose:** Enrich job data dengan AI (job_summary, job_perks, skills)  
**Impact:** HIGH - Core business logic  
**Usage:** Daily cron jobs  
**Changes Needed:**
- Replace hardcoded model dengan provider-aware config
- Add fallback mechanism (OpenAI → DeepSeek)
- Update cost calculation

#### `scripts/enrich-companies.ts`
**Purpose:** Enrich company data dengan AI (industry, description, culture, etc.)  
**Impact:** HIGH - Core business logic  
**Usage:** Daily cron jobs  
**Changes Needed:**
- Replace hardcoded model dengan provider-aware config
- Add fallback mechanism
- Update cost calculation

### 🟢 Priority 3: Article Generation

#### `lib/ai/generateArticle.ts`
**Purpose:** Generate full articles dari job samples  
**Impact:** MEDIUM - Content generation  
**Changes Needed:**
- Update model references
- Provider-aware client initialization

#### `lib/ai/readabilityRewrite.ts`
**Purpose:** Improve article readability  
**Impact:** MEDIUM - Content quality  
**Changes Needed:**
- Update model reference
- Provider-aware client

### 🔵 Priority 4: API Routes

#### `app/api/cron/ai-outline/route.ts`
#### `app/api/cron/ai-outline-all/route.ts`
#### `app/api/cron/ai-draft/route.ts`
#### `app/api/cron/ai-draft-all/route.ts`

**Purpose:** API endpoints untuk article generation pipeline  
**Impact:** MEDIUM - API functionality  
**Changes Needed:**
- Update model environment variables
- Provider-aware client initialization

---

## 3️⃣ Recommendations: DeepSeek Integration

### 3.1 Architecture Strategy

**Option A: Provider Abstraction (Recommended)**
- Create `lib/ai/provider.ts` dengan interface untuk multiple providers
- Support OpenAI dan DeepSeek dengan same interface
- Environment-based provider selection
- Fallback mechanism (try OpenAI, fallback to DeepSeek)

**Option B: Direct Replacement**
- Replace OpenAI dengan DeepSeek secara langsung
- Minimal changes tapi kurang flexible

**Option C: Hybrid Approach**
- Keep OpenAI sebagai primary
- Use DeepSeek sebagai fallback atau untuk specific use cases
- Best of both worlds

### 3.2 Implementation Plan

#### Step 1: Create Provider Abstraction Layer

**File:** `lib/ai/provider.ts`

```typescript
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

export function createAIProviderClient(config: AIProviderConfig): AIProviderClient {
  const provider = config.provider || (process.env.AI_PROVIDER as AIProvider) || 'openai';
  
  if (provider === 'deepseek') {
    const OpenAI = require('openai');
    return new OpenAI({
      apiKey: config.apiKey || process.env.DEEPSEEK_API_KEY!,
      baseURL: config.baseURL || 'https://api.deepseek.com',
    });
  }
  
  // Default: OpenAI
  const OpenAI = require('openai');
  return new OpenAI({
    apiKey: config.apiKey || process.env.OPENAI_API_KEY!,
  });
}
```

#### Step 2: Update withUsage.ts

**File:** `lib/ai/withUsage.ts`

```typescript
import { createAIProviderClient, type AIProviderClient, type ChatCompletionResponse } from "./provider";
import { TokenUsage } from "./cost";

// Determine provider from environment
const provider = (process.env.AI_PROVIDER as 'openai' | 'deepseek') || 'openai';
const apiKey = provider === 'deepseek' 
  ? process.env.DEEPSEEK_API_KEY! 
  : process.env.OPENAI_API_KEY!;

const client = createAIProviderClient({
  provider,
  apiKey,
});

export interface UsageResult<T> {
  ok: boolean;
  data?: T;
  usage?: TokenUsage;
  reason?: string;
}

export async function withUsage(
  fn: (client: AIProviderClient) => Promise<ChatCompletionResponse>
): Promise<UsageResult<ChatCompletionResponse>> {
  try {
    const response = await fn(client);
    const usage = response.usage
      ? {
          prompt_tokens: response.usage.prompt_tokens || 0,
          completion_tokens: response.usage.completion_tokens || 0,
          total_tokens: response.usage.total_tokens || 0,
        }
      : undefined;

    return {
      ok: true,
      data: response,
      usage,
    };
  } catch (e: any) {
    return {
      ok: false,
      reason: e?.message || "LLM error",
    };
  }
}

export function extractText(response: ChatCompletionResponse): string {
  return response.choices[0]?.message?.content?.trim() || "";
}
```

#### Step 3: Update Cost Calculation

**File:** `lib/ai/cost.ts`

```typescript
/**
 * Pricing per 1K tokens
 * 
 * OpenAI GPT-4o-mini:
 * - Input:  $0.15 per 1M tokens → $0.00015 per 1K tokens
 * - Output: $0.60 per 1M tokens → $0.00060 per 1K tokens
 * 
 * DeepSeek Chat (deepseek-chat):
 * - Input:  $0.14 per 1M tokens → $0.00014 per 1K tokens
 * - Output: $0.28 per 1M tokens → $0.00028 per 1K tokens
 */

const provider = (process.env.AI_PROVIDER as 'openai' | 'deepseek') || 'openai';

export const PRICE_IN = provider === 'deepseek'
  ? Number(process.env.DEEPSEEK_PRICE_INPUT_PER_1K ?? "0.00014")
  : Number(process.env.OPENAI_PRICE_INPUT_PER_1K ?? "0.00015");

export const PRICE_OUT = provider === 'deepseek'
  ? Number(process.env.DEEPSEEK_PRICE_OUTPUT_PER_1K ?? "0.00028")
  : Number(process.env.OPENAI_PRICE_OUTPUT_PER_1K ?? "0.00060");

export interface TokenUsage {
  prompt_tokens: number;
  completion_tokens: number;
  total_tokens: number;
}

export function estimateCost({ inTokens, outTokens }: { inTokens: number; outTokens: number }): number {
  const cost = (inTokens * PRICE_IN + outTokens * PRICE_OUT) / 1000;
  return Number(cost.toFixed(6));
}

export function estimateCostFromUsage(usage: TokenUsage): number {
  return estimateCost({
    inTokens: usage.prompt_tokens,
    outTokens: usage.completion_tokens,
  });
}
```

#### Step 4: Update Model Configuration

**File:** `lib/ai/config.ts` (NEW)

```typescript
export type AIProvider = 'openai' | 'deepseek';

export function getDefaultModel(provider?: AIProvider): string {
  const p = provider || (process.env.AI_PROVIDER as AIProvider) || 'openai';
  
  if (p === 'deepseek') {
    return process.env.DEEPSEEK_MODEL || 'deepseek-chat';
  }
  
  return process.env.OPENAI_MODEL || 'gpt-4o-mini';
}

export function getModelForUseCase(useCase: 'outline' | 'draft' | 'enrichment' | 'rewrite'): string {
  const provider = (process.env.AI_PROVIDER as AIProvider) || 'openai';
  
  if (useCase === 'outline') {
    return process.env.AI_ENGINE_OUTLINE || getDefaultModel(provider);
  }
  
  if (useCase === 'draft') {
    return process.env.AI_ENGINE_DRAFT || process.env.AI_ENGINE_OUTLINE || getDefaultModel(provider);
  }
  
  return getDefaultModel(provider);
}
```

#### Step 5: Update Enrichment Scripts

**File:** `scripts/enrich-jobs.ts`

```typescript
// Replace hardcoded model
import { getModelForUseCase } from "../lib/ai/config";

const model = getModelForUseCase('enrichment');

// Update OpenAI client initialization
import { createAIProviderClient } from "../lib/ai/provider";

const provider = (process.env.AI_PROVIDER as 'openai' | 'deepseek') || 'openai';
const apiKey = provider === 'deepseek'
  ? process.env.DEEPSEEK_API_KEY!
  : process.env.OPENAI_API_KEY!;

const openai = createAIProviderClient({
  provider,
  apiKey,
});
```

**File:** `scripts/enrich-companies.ts` - Same changes

#### Step 6: Add Fallback Mechanism (Optional)

**File:** `lib/ai/withUsageFallback.ts` (NEW)

```typescript
import { withUsage, type UsageResult } from "./withUsage";
import { createAIProviderClient, type ChatCompletionOptions } from "./provider";
import { type TokenUsage } from "./cost";

export async function withUsageFallback(
  options: ChatCompletionOptions,
  primaryProvider: 'openai' | 'deepseek' = 'openai'
): Promise<UsageResult<any>> {
  // Try primary provider first
  const primaryClient = createAIProviderClient({
    provider: primaryProvider,
    apiKey: primaryProvider === 'deepseek' 
      ? process.env.DEEPSEEK_API_KEY!
      : process.env.OPENAI_API_KEY!,
  });
  
  try {
    const result = await withUsage((client) =>
      primaryClient.chat.completions.create(options)
    );
    
    if (result.ok) {
      return result;
    }
  } catch (error) {
    console.warn(`[AI] Primary provider (${primaryProvider}) failed, trying fallback...`);
  }
  
  // Fallback to secondary provider
  const fallbackProvider = primaryProvider === 'openai' ? 'deepseek' : 'openai';
  const fallbackClient = createAIProviderClient({
    provider: fallbackProvider,
    apiKey: fallbackProvider === 'deepseek'
      ? process.env.DEEPSEEK_API_KEY!
      : process.env.OPENAI_API_KEY!,
  });
  
  return await withUsage((client) =>
    fallbackClient.chat.completions.create(options)
  );
}
```

---

## 4️⃣ Environment Variables Setup

### Required Variables

```env
# Primary AI Provider (openai | deepseek)
AI_PROVIDER=deepseek

# DeepSeek Configuration
DEEPSEEK_API_KEY=sk-...
DEEPSEEK_MODEL=deepseek-chat
DEEPSEEK_BASE_URL=https://api.deepseek.com
DEEPSEEK_PRICE_INPUT_PER_1K=0.00014
DEEPSEEK_PRICE_OUTPUT_PER_1K=0.00028

# OpenAI Configuration (fallback/backup)
OPENAI_API_KEY=sk-...  # Keep for fallback
OPENAI_MODEL=gpt-4o-mini
OPENAI_PRICE_INPUT_PER_1K=0.00015
OPENAI_PRICE_OUTPUT_PER_1K=0.00060

# Use-case specific models (optional)
AI_ENGINE_OUTLINE=deepseek-chat
AI_ENGINE_DRAFT=deepseek-chat
AI_ENGINE_TOPICS=deepseek-chat
```

### Migration Strategy

1. **Phase 1:** Add DeepSeek support alongside OpenAI (no breaking changes)
2. **Phase 2:** Test DeepSeek dengan subset operations
3. **Phase 3:** Switch default provider ke DeepSeek
4. **Phase 4:** Keep OpenAI sebagai fallback

---

## 5️⃣ Error Handling & Fallback

### Recommended Pattern

```typescript
async function enrichWithFallback(prompt: string) {
  const providers: Array<'openai' | 'deepseek'> = ['deepseek', 'openai'];
  
  for (const provider of providers) {
    try {
      const client = createAIProviderClient({
        provider,
        apiKey: provider === 'deepseek'
          ? process.env.DEEPSEEK_API_KEY!
          : process.env.OPENAI_API_KEY!,
      });
      
      const result = await client.chat.completions.create({
        model: getDefaultModel(provider),
        messages: [{ role: 'user', content: prompt }],
      });
      
      return result;
    } catch (error) {
      console.warn(`[AI] Provider ${provider} failed:`, error);
      if (provider === providers[providers.length - 1]) {
        throw error; // Last provider failed
      }
      continue; // Try next provider
    }
  }
}
```

---

## 6️⃣ Testing Checklist

- [ ] Test job enrichment dengan DeepSeek
- [ ] Test company enrichment dengan DeepSeek
- [ ] Test article generation dengan DeepSeek
- [ ] Verify cost calculation accuracy
- [ ] Test fallback mechanism (DeepSeek → OpenAI)
- [ ] Test environment variable configuration
- [ ] Compare output quality OpenAI vs DeepSeek
- [ ] Monitor token usage & costs
- [ ] Test error handling & retries

---

## 7️⃣ Code Examples

### Example 1: Minimal Change (Direct Replacement)

**Before:**
```typescript
import OpenAI from "openai";
const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY! });

const response = await client.chat.completions.create({
  model: "gpt-4o-mini",
  messages: [{ role: "user", content: "Hello" }],
});
```

**After:**
```typescript
import OpenAI from "openai";
const client = new OpenAI({
  apiKey: process.env.DEEPSEEK_API_KEY!,
  baseURL: "https://api.deepseek.com",
});

const response = await client.chat.completions.create({
  model: "deepseek-chat",
  messages: [{ role: "user", content: "Hello" }],
});
```

### Example 2: Provider Abstraction (Recommended)

**Before:**
```typescript
const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY! });
const response = await client.chat.completions.create({...});
```

**After:**
```typescript
import { createAIProviderClient, getModelForUseCase } from "@/lib/ai/provider";

const client = createAIProviderClient({
  provider: (process.env.AI_PROVIDER as 'openai' | 'deepseek') || 'deepseek',
  apiKey: process.env.DEEPSEEK_API_KEY!,
});

const response = await client.chat.completions.create({
  model: getModelForUseCase('enrichment'),
  messages: [...],
});
```

---

## 8️⃣ Migration Priority Order

1. ✅ **lib/ai/provider.ts** - Create provider abstraction
2. ✅ **lib/ai/withUsage.ts** - Update core wrapper
3. ✅ **lib/ai/cost.ts** - Add DeepSeek pricing
4. ✅ **lib/ai/config.ts** - Model configuration helper
5. ✅ **scripts/enrich-jobs.ts** - Update job enrichment
6. ✅ **scripts/enrich-companies.ts** - Update company enrichment
7. ✅ **lib/ai/generateArticle.ts** - Update article generation
8. ✅ **lib/ai/readabilityRewrite.ts** - Update readability
9. ✅ **app/api/cron/ai-*** - Update API routes

---

## 9️⃣ Benefits of DeepSeek Integration

1. **Cost Savings:** ~50% cheaper than OpenAI GPT-4o-mini
2. **API Compatibility:** Same OpenAI SDK format
3. **Performance:** Comparable quality untuk most use cases
4. **Redundancy:** Fallback option jika OpenAI down
5. **Flexibility:** Easy switching between providers

---

## 🔟 Next Steps

1. Review dan approve architecture approach
2. Implement provider abstraction layer
3. Update core AI files
4. Test dengan small batch
5. Monitor costs & quality
6. Gradually migrate semua operations
7. Document changes untuk team

---

**Questions?** Contact dev team atau create issue di repository.

