# DeepSeek Migration Checklist

## 📋 Files to Update

### ✅ Already Created (New Files)
- [x] `lib/ai/provider.ts` - Provider abstraction layer
- [x] `lib/ai/config.ts` - Model configuration helper
- [x] `docs/DEEPSEEK_INTEGRATION_AUDIT.md` - Full audit report
- [x] `docs/DEEPSEEK_QUICK_START.md` - Quick start guide
- [x] `docs/DEEPSEEK_MIGRATION_CHECKLIST.md` - This file

### 🔴 Priority 1: Core Infrastructure (Must Update)

#### `lib/ai/withUsage.ts`
**Status:** ⚠️ Needs Update  
**Changes:**
- Import `createClientFromEnv` from `./provider`
- Replace `new OpenAI(...)` dengan `createClientFromEnv()`
- Update type references ke `ChatCompletionResponse` dari provider

**Current:**
```typescript
import OpenAI from "openai";
const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY! });
```

**After:**
```typescript
import { createClientFromEnv } from "./provider";
const client = createClientFromEnv();
```

#### `lib/ai/cost.ts`
**Status:** ⚠️ Needs Update  
**Changes:**
- Import `getDefaultProvider` dari `./provider`
- Update `PRICE_IN` dan `PRICE_OUT` untuk support DeepSeek pricing
- Add provider-aware pricing logic

**Current:**
```typescript
export const PRICE_IN = Number(process.env.OPENAI_PRICE_INPUT_PER_1K ?? "0.00015");
export const PRICE_OUT = Number(process.env.OPENAI_PRICE_OUTPUT_PER_1K ?? "0.00060");
```

**After:**
```typescript
import { getDefaultProvider } from "./provider";

const provider = getDefaultProvider();
export const PRICE_IN = provider === 'deepseek'
  ? Number(process.env.DEEPSEEK_PRICE_INPUT_PER_1K ?? "0.00014")
  : Number(process.env.OPENAI_PRICE_INPUT_PER_1K ?? "0.00015");

export const PRICE_OUT = provider === 'deepseek'
  ? Number(process.env.DEEPSEEK_PRICE_OUTPUT_PER_1K ?? "0.00028")
  : Number(process.env.OPENAI_PRICE_OUTPUT_PER_1K ?? "0.00060");
```

### 🟡 Priority 2: Enrichment Scripts

#### `scripts/enrich-jobs.ts`
**Status:** ⚠️ Needs Update  
**Changes:**
- Import `createClientFromEnv` dan `getModelForUseCase`
- Replace hardcoded `model = "gpt-4o-mini"`
- Replace `new OpenAI(...)` dengan `createClientFromEnv()`
- Update cost calculation references

**Lines to update:**
- Line 47: `import OpenAI from "openai";`
- Line 71: `const model = "gpt-4o-mini";`
- Line 306-308: OpenAI client initialization
- Line 622-624: OpenAI client initialization (in runEnrichJobs)

#### `scripts/enrich-companies.ts`
**Status:** ⚠️ Needs Update  
**Changes:**
- Same as enrich-jobs.ts
- Import `createClientFromEnv` dan `getModelForUseCase`
- Replace hardcoded model
- Replace OpenAI client initialization

**Lines to update:**
- Line 16: `import OpenAI from "openai";`
- Line 51: `const model = "gpt-4o-mini";`
- Line 541-543: OpenAI client initialization

### 🟢 Priority 3: Article Generation

#### `lib/ai/generateArticle.ts`
**Status:** ⚠️ Needs Update  
**Changes:**
- Import `getModelForUseCase`
- Replace hardcoded `model: "gpt-4o-mini"` (2 occurrences)
- Update client initialization

**Lines to update:**
- Line 1: `import OpenAI from "openai";`
- Line 5: `const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY! });`
- Line 221: `model: "gpt-4o-mini",`
- Line 250: `model: "gpt-4o-mini",`

#### `lib/ai/readabilityRewrite.ts`
**Status:** ⚠️ Needs Update  
**Changes:**
- Import `createClientFromEnv` dan `getModelForUseCase`
- Replace hardcoded model
- Update client initialization

**Lines to update:**
- Line 1: `import OpenAI from "openai";`
- Line 5: `const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY! });`
- Line 48: `model: "gpt-4o-mini",`

### 🔵 Priority 4: API Routes

#### `app/api/cron/ai-outline/route.ts`
**Status:** ⚠️ Needs Update  
**Changes:**
- Import `createClientFromEnv` dan `getModelForUseCase`
- Replace OpenAI client initialization
- Update model selection logic

**Lines to update:**
- Line 6: `import OpenAI from "openai";`
- Line 12: `const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY! });`
- Line 14-15: Model selection logic

#### `app/api/cron/ai-outline-all/route.ts`
**Status:** ⚠️ Needs Update  
**Changes:** Same as ai-outline/route.ts

**Lines to update:**
- Line 6: `import OpenAI from "openai";`
- Line 13: `const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY! });`
- Line 15-16: Model selection

#### `app/api/cron/ai-draft/route.ts`
**Status:** ⚠️ Needs Update  
**Changes:** Same pattern

**Lines to update:**
- Line 5: `import OpenAI from "openai";`
- Line 12: `const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY! });`
- Line 14-15: Model selection

#### `app/api/cron/ai-draft-all/route.ts`
**Status:** ⚠️ Needs Update  
**Changes:** Same pattern

**Lines to update:**
- Line 6: `import OpenAI from "openai";`
- Line 13: `const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY! });`
- Line 15-16: Model selection

---

## 🔧 Implementation Steps

### Step 1: Update Core Files
1. Update `lib/ai/withUsage.ts`
2. Update `lib/ai/cost.ts`
3. Test dengan simple script

### Step 2: Update Enrichment Scripts
1. Update `scripts/enrich-jobs.ts`
2. Update `scripts/enrich-companies.ts`
3. Test dengan small batch

### Step 3: Update Article Generation
1. Update `lib/ai/generateArticle.ts`
2. Update `lib/ai/readabilityRewrite.ts`
3. Test article generation

### Step 4: Update API Routes
1. Update all `app/api/cron/ai-*` routes
2. Test API endpoints
3. Verify cron jobs work

### Step 5: Testing & Validation
1. Run full test suite
2. Compare costs OpenAI vs DeepSeek
3. Monitor quality metrics
4. Document any issues

---

## 🧪 Testing Commands

```bash
# Test job enrichment
npm run enrich:jobs

# Test company enrichment
npm run enrich:companies

# Test API endpoints
curl "http://localhost:3000/api/cron/ai-outline?topic=react&secret=YOUR_SECRET"
curl "http://localhost:3000/api/cron/ai-draft?topic=react&secret=YOUR_SECRET"

# Health check
npm run health
```

---

## 📊 Migration Status Tracker

| File | Status | Priority | Notes |
|------|--------|----------|-------|
| `lib/ai/provider.ts` | ✅ Created | P0 | New abstraction layer |
| `lib/ai/config.ts` | ✅ Created | P0 | Model config helper |
| `lib/ai/withUsage.ts` | ⚠️ Pending | P1 | Core wrapper |
| `lib/ai/cost.ts` | ⚠️ Pending | P1 | Cost calculation |
| `scripts/enrich-jobs.ts` | ⚠️ Pending | P2 | Job enrichment |
| `scripts/enrich-companies.ts` | ⚠️ Pending | P2 | Company enrichment |
| `lib/ai/generateArticle.ts` | ⚠️ Pending | P3 | Article generation |
| `lib/ai/readabilityRewrite.ts` | ⚠️ Pending | P3 | Readability |
| `app/api/cron/ai-outline/route.ts` | ⚠️ Pending | P4 | API route |
| `app/api/cron/ai-outline-all/route.ts` | ⚠️ Pending | P4 | API route |
| `app/api/cron/ai-draft/route.ts` | ⚠️ Pending | P4 | API route |
| `app/api/cron/ai-draft-all/route.ts` | ⚠️ Pending | P4 | API route |

---

## 🎯 Success Criteria

- [ ] All files updated dengan provider abstraction
- [ ] Environment variables documented
- [ ] Tests passing dengan DeepSeek
- [ ] Cost calculation accurate
- [ ] Fallback mechanism working
- [ ] No breaking changes untuk existing code
- [ ] Documentation updated

---

## 📝 Notes

- **Backward Compatibility:** Semua changes harus backward compatible
- **Environment Variables:** Default tetap OpenAI jika tidak di-set
- **Testing:** Test dengan small batches dulu sebelum full migration
- **Monitoring:** Track costs & quality metrics selama migration

