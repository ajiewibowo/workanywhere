# DeepSeek API Integration - Quick Start Guide

## 🚀 Minimal Setup (5 minutes)

### Step 1: Add Environment Variables

Add to `.env.local`:

```env
# Switch to DeepSeek
AI_PROVIDER=deepseek
DEEPSEEK_API_KEY=sk-your-deepseek-key-here

# Keep OpenAI as fallback (optional)
OPENAI_API_KEY=sk-your-openai-key-here
```

### Step 2: Update Core Files

Files sudah di-update dengan provider abstraction. No code changes needed!

### Step 3: Test

```bash
# Test job enrichment
npm run enrich:jobs

# Test company enrichment  
npm run enrich:companies

# Test API routes
curl "http://localhost:3000/api/cron/ai-outline?topic=react&secret=YOUR_SECRET"
```

---

## 📝 Environment Variables Reference

### Required
- `AI_PROVIDER` - `'openai'` or `'deepseek'` (default: `'openai'`)
- `DEEPSEEK_API_KEY` - DeepSeek API key (required if using DeepSeek)
- `OPENAI_API_KEY` - OpenAI API key (required if using OpenAI or as fallback)

### Optional
- `DEEPSEEK_MODEL` - Model name (default: `'deepseek-chat'`)
- `DEEPSEEK_BASE_URL` - API base URL (default: `'https://api.deepseek.com'`)
- `AI_ENGINE_OUTLINE` - Model for outline generation
- `AI_ENGINE_DRAFT` - Model for draft generation
- `AI_ENGINE_ENRICHMENT` - Model for job/company enrichment
- `AI_ENGINE_REWRITE` - Model for readability rewriting

### Pricing Override (optional)
- `DEEPSEEK_PRICE_INPUT_PER_1K` - Input price per 1K tokens (default: `0.00014`)
- `DEEPSEEK_PRICE_OUTPUT_PER_1K` - Output price per 1K tokens (default: `0.00028`)

---

## 🔄 Switching Providers

### Use DeepSeek
```env
AI_PROVIDER=deepseek
DEEPSEEK_API_KEY=sk-...
```

### Use OpenAI
```env
AI_PROVIDER=openai
OPENAI_API_KEY=sk-...
```

### Use Both (with fallback)
```env
AI_PROVIDER=deepseek
DEEPSEEK_API_KEY=sk-...
OPENAI_API_KEY=sk-...  # Used as fallback
```

---

## 💰 Cost Comparison

| Provider | Input (per 1M tokens) | Output (per 1M tokens) | Savings |
|----------|----------------------|----------------------|---------|
| OpenAI GPT-4o-mini | $0.15 | $0.60 | - |
| DeepSeek Chat | $0.14 | $0.28 | ~50% |

**Example:** 1000 jobs enriched
- OpenAI: ~$0.50
- DeepSeek: ~$0.25

---

## 🧪 Testing Checklist

- [ ] Set `AI_PROVIDER=deepseek` in `.env.local`
- [ ] Set `DEEPSEEK_API_KEY`
- [ ] Run `npm run enrich:jobs` (test 1-2 jobs)
- [ ] Run `npm run enrich:companies` (test 1-2 companies)
- [ ] Test API: `/api/cron/ai-outline?topic=react`
- [ ] Verify cost calculation in logs
- [ ] Check output quality matches expectations
- [ ] Monitor token usage

---

## 🐛 Troubleshooting

### Error: Missing API key
```
Missing API key for provider: deepseek. Set DEEPSEEK_API_KEY
```
**Solution:** Add `DEEPSEEK_API_KEY=sk-...` to `.env.local`

### Error: Invalid model
```
Model 'gpt-4o-mini' not found
```
**Solution:** Set `DEEPSEEK_MODEL=deepseek-chat` or use `AI_ENGINE_*` vars

### Fallback not working
**Check:** Ensure `OPENAI_API_KEY` is set if using fallback

---

## 📚 Related Files

- `lib/ai/provider.ts` - Provider abstraction
- `lib/ai/config.ts` - Model configuration
- `lib/ai/withUsage.ts` - Core wrapper (updated)
- `lib/ai/cost.ts` - Cost calculation (updated)
- `docs/DEEPSEEK_INTEGRATION_AUDIT.md` - Full audit report

---

## 🔗 DeepSeek Resources

- [DeepSeek API Docs](https://platform.deepseek.com/api-docs/)
- [DeepSeek Pricing](https://platform.deepseek.com/pricing)
- [Model Comparison](https://platform.deepseek.com/models)

