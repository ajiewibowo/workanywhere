# Role Enrichment System

Storage dan pipeline untuk hero enrichment yang 100% idempotent.

## 📁 File Structure

```
lib/programmatic/enrichment/
├── save-hero.ts           # Helper untuk menyimpan hero enriched (idempotent)
├── generate-hero-copy.ts  # LLM generator untuk hero + summary
├── enrich-hero.ts         # Main enrichment logic
└── README.md             # Documentation (this file)

cli/
├── test-hero-enrichment.ts   # Test single role enrichment
└── enrich-all-heroes.ts      # Batch enrichment untuk semua roles
```

## 🎯 How It Works

### 1. **Data Loader** ([lib/roles/get-role-insights-data.ts](../../roles/get-role-insights-data.ts))

Loader membaca `hero` dan `summary` dari Supabase:

```typescript
const { data: enriched } = await supabaseAdmin
  .from("role_enriched")
  .select("hero, summary")
  .eq("slug", normalizedSlug)
  .maybeSingle();

// Fallback ke null jika tidak ada
hero: enriched?.hero ?? null
summary: enriched?.summary ?? null
```

### 2. **Save Helper** ([save-hero.ts](./save-hero.ts))

Helper idempotent untuk menyimpan hero:

- ✅ Cek existing row dulu
- ✅ Skip jika sudah ada (idempotent)
- ✅ Upsert ke Supabase

### 3. **LLM Generator** ([generate-hero-copy.ts](./generate-hero-copy.ts))

Generate hero copy via OpenAI GPT-4o-mini:

- Input: Role insights (title, salary, skills, metrics)
- Output: Hero (35-50 words) + Summary (50-70 words)
- Fallback: Safe defaults jika API key tidak tersedia

### 4. **Enrichment Logic** ([enrich-hero.ts](./enrich-hero.ts))

Main orchestrator yang idempotent:

```typescript
export async function enrichHeroIfNeeded(slug: string) {
  // 1. Check if already enriched
  // 2. Generate via LLM if needed
  // 3. Save to DB
}
```

## 🚀 Usage

### Test Single Role

```bash
pnpm tsx cli/test-hero-enrichment.ts software-engineer
```

### Batch Enrich All Roles

```bash
pnpm tsx cli/enrich-all-heroes.ts
```

Safe to run multiple times - akan skip roles yang sudah di-enrich.

## ✅ Idempotent Design

Pipeline ini 100% idempotent:

1. ✅ **Check before generate**: Cek DB dulu sebelum LLM call
2. ✅ **Safe to re-run**: Tidak akan re-generate jika sudah ada
3. ✅ **No overwrite**: Tidak akan overwrite data existing
4. ✅ **Graceful fallback**: Fallback ke default jika LLM error

## 📦 Database Schema

Table: `role_enriched`

```sql
-- Kolom baru (ditambahkan manual atau via migration)
hero TEXT         -- LLM-generated hero copy (35-50 words)
summary TEXT      -- LLM-generated summary (50-70 words)
```

## 🔧 Environment Variables

Required:

```env
OPENAI_API_KEY=sk-...
NEXT_PUBLIC_SUPABASE_URL=https://...
SUPABASE_SERVICE_ROLE_KEY=...
```

Jika `OPENAI_API_KEY` tidak tersedia, akan fallback ke default copy.

## 📝 Type Definitions

```typescript
export type RoleInsightsData = {
  // ... existing fields
  hero?: string | null;      // NEW
  summary?: string | null;   // NEW
}
```

## 🎨 Integration Points

Hero dan summary akan digunakan di:

1. **Role Page Hero Section** - Display enriched hero copy
2. **SEO Meta Tags** - Use summary for meta description
3. **Social Sharing** - OG description from summary

## 🔄 Migration Path

1. ✅ Add `hero` and `summary` fields to type (backward compatible)
2. ✅ Loader reads from DB with null fallback
3. ✅ Run batch enrichment: `pnpm tsx cli/enrich-all-heroes.ts`
4. 🔲 Update UI components to display hero/summary
5. 🔲 Add to SEO meta tags

## 🚨 Important Notes

- **Server-only**: Semua file ini server-side only
- **No global refactor**: Tidak ada perubahan struktur folder
- **Backward compatible**: Type definitions nullable untuk compatibility
- **Rate limiting**: Batch script includes 1s delay between API calls
