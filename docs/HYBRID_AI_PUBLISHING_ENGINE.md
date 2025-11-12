# Hybrid AI Publishing Engine

## Overview

Sistem "Hybrid AI Publishing Engine" untuk WorkAnywhere.pro yang menggabungkan auto-generate topic + outline + mini draft (gpt-4o-mini) dengan manual refinement GPT-5 web sebelum publish.

**Tujuan**: Scalable, murah, tetap berkualitas tinggi.

## Alur Kerja

```
1. Generate Topics (Weekly)
   /api/cron/ai-topics
   ↓
2. Generate Outline (Per Topic)
   /api/cron/ai-outline?topic=xxx
   ↓
3. Generate Mini Draft (Per Topic)
   /api/cron/ai-draft?topic=xxx
   ↓
4. Manual Refinement (GPT-5 Web)
   User paste hasil GPT-5 di dashboard
   ↓
5. Import & Publish
   Artikel masuk ke articles table (published=false)
```

## Database Schema

### Table: `article_drafts`

```sql
create table article_drafts (
  id uuid primary key default uuid_generate_v4(),
  slug text unique not null,
  topic text not null,
  outline text not null,  -- JSON string
  draft_md text,
  word_count integer,
  flesch numeric(5,2),
  created_at timestamptz default now(),
  status text default 'draft' check (status in ('draft', 'ready_for_gpt5', 'imported')),
  note text
);
```

**Migration**: Jalankan `supabase-article-drafts-migration.sql`

## API Endpoints

### 1. `/api/cron/ai-topics`

Generate topik mingguan otomatis.

**Input**: `?secret=SECRET`

**Output**: 
```json
{
  "ok": true,
  "topics": ["react", "typescript", "aws", "flutter", "ui/ux", "golang"],
  "totalFound": 20,
  "newTopics": 6
}
```

**Logic**:
- Fetch dari Supabase jobs (distinct skill tags / job titles)
- Pilih topik potensial (20 top keywords mingguan)
- Filter yang belum punya draft di `article_drafts`

**Discord Log**:
```
🧩 AI Topics
Count: 6
Topics: react, typescript, aws, flutter, ui/ux, golang
Status: READY FOR OUTLINE
```

### 2. `/api/cron/ai-outline`

Generate outline untuk topic.

**Input**: `?topic=xxx&secret=SECRET`

**Output**:
```json
{
  "ok": true,
  "topic": "react",
  "slug": "react",
  "outline": {
    "title": "Remote React Jobs: A Complete Guide",
    "sections": [
      { "h2": "Introduction", "desc": "..." },
      { "h2": "Skills Required", "desc": "..." }
    ]
  },
  "sectionsCount": 5
}
```

**Logic**:
- Ambil 10–15 job posts terkait topic dari Supabase
- Panggil gpt-4o-mini untuk generate outline (5–7 H2s)
- Simpan ke `article_drafts` dengan status='draft'

**Discord Log**:
```
🧠 AI Outline
Topic: react
Sections: 5
Status: OUTLINE READY
```

### 3. `/api/cron/ai-draft`

Generate short markdown draft (300–600 kata).

**Input**: `?topic=xxx&secret=SECRET`

**Output**:
```json
{
  "ok": true,
  "topic": "react",
  "slug": "react",
  "wordCount": 450,
  "flesch": 65.2,
  "draft": { ... }
}
```

**Logic**:
- Ambil outline dari `article_drafts` by topic
- Panggil gpt-4o-mini untuk generate draft (max 600 words)
- Simpan hasil ke `draft_md`, isi `word_count`, `flesch`
- Update status='ready_for_gpt5'

**Discord Log**:
```
📝 AI Draft
Topic: react
WordCount: 450
Flesch: 65.2
Status: READY FOR GPT-5 EXPANSION
```

### 4. `/api/articles/import-draft`

Import GPT-5 expanded article.

**Input**: 
```json
{
  "slug": "react",
  "content": "# Full Article Markdown..."
}
```

**Output**:
```json
{
  "ok": true,
  "article": { ... },
  "message": "Article imported successfully"
}
```

**Logic**:
- Extract title & excerpt dari markdown
- Calculate word_count & flesch
- Insert ke `articles` table (published=false)
- Update draft status='imported'
- Discord log: `🪄 GPT-5 Expansion imported: {slug} ✅`

## Dashboard: `/blog/preview`

### Tabs

1. **Articles** - List semua artikel dari `articles` table
2. **Drafts (AI)** - List semua dari `article_drafts` table

### Drafts Table Columns

- Topic / Slug
- Status badge (🟡 draft, 🟢 ready_for_gpt5, 🔵 imported)
- Word Count
- Flesch
- Created At
- Actions: "📋 Paste from Clipboard" button

### Paste from Clipboard Modal

1. Klik "📋 Paste from Clipboard"
2. Modal muncul dengan:
   - Recommended GPT-5 prompt (display)
   - Textarea (auto-paste)
   - Button "Save as Article"
3. User paste hasil GPT-5 expansion
4. Klik "Save as Article"
5. Artikel masuk ke `articles` table (published=false)

### Recommended GPT-5 Prompt

```
You are a professional content writer.
Expand the following outline + draft into a 1,300–1,600 word article.
- Keep facts intact, natural tone, no repetition.
- Use transitions, examples, and subheadings.
- Target readability score 60–70.
- Markdown format only.
```

## Environment Variables

Tambahkan di `.env.local`:

```env
# AI Engine Models (default: gpt-4o-mini)
AI_ENGINE_TOPICS=gpt-4o-mini
AI_ENGINE_OUTLINE=gpt-4o-mini
AI_ENGINE_DRAFT=gpt-4o-mini

# Discord Webhook untuk AI Articles (optional, fallback ke DISCORD_WEBHOOK_URL)
DISCORD_WEBHOOK_AI_ARTICLES=https://discord.com/api/webhooks/...

# Existing vars
CRON_SECRET=your-secret
OPENAI_API_KEY=sk-...
SUPABASE_URL=...
SUPABASE_SERVICE_ROLE_KEY=...
```

## Testing Flow

### 1. Generate Topics
```bash
curl "http://localhost:3000/api/cron/ai-topics?secret=YOUR_SECRET"
```

### 2. Generate Outline
```bash
curl "http://localhost:3000/api/cron/ai-outline?topic=react&secret=YOUR_SECRET"
```

### 3. Generate Draft
```bash
curl "http://localhost:3000/api/cron/ai-draft?topic=react&secret=YOUR_SECRET"
```

### 4. View Drafts
Visit: `http://localhost:3000/blog/preview?tab=drafts`

### 5. Import GPT-5 Expansion
- Klik "📋 Paste from Clipboard"
- Paste hasil GPT-5
- Klik "Save as Article"

### 6. View Article
Visit: `http://localhost:3000/blog/preview` (Articles tab)

## Cron Schedule (Vercel)

Tambahkan di `vercel.json`:

```json
{
  "crons": [
    {
      "path": "/api/cron/ai-topics?secret=YOUR_SECRET",
      "schedule": "0 4 * * 1"
    }
  ]
}
```

**Schedule**: `0 4 * * 1` = Setiap Senin jam 4 AM UTC (generate topics mingguan)

## Status Badges

- 🟡 **draft** - Outline sudah dibuat, draft belum
- 🟢 **ready_for_gpt5** - Draft sudah dibuat, siap untuk GPT-5 expansion
- 🔵 **imported** - Sudah di-import ke articles table

## Cost Optimization

- Semua AI generation menggunakan **gpt-4o-mini** (murah)
- Manual refinement menggunakan **GPT-5 web** (user bayar sendiri)
- Estimated cost per draft: ~$0.001-0.005 USD

## File Structure

```
lib/
  repos/
    articleDraftsRepo.ts      # CRUD untuk article_drafts
    articlesRepo.ts            # CRUD untuk articles (existing)
    jobsRepo.ts               # Get jobs by topic (existing)

app/
  api/
    cron/
      ai-topics/route.ts      # Generate topics
      ai-outline/route.ts     # Generate outline
      ai-draft/route.ts       # Generate draft
    articles/
      import-draft/route.ts   # Import GPT-5 expansion

  blog/
    preview/
      page.tsx                # Dashboard dengan tabs
      paste-draft-button.tsx  # Client component untuk paste

supabase-article-drafts-migration.sql  # Migration SQL
```

## Logging

Semua route kirim Discord embed ke `DISCORD_WEBHOOK_AI_ARTICLES` dengan format:

```
🧩 AI Topics / 🧠 AI Outline / 📝 AI Draft / 🪄 GPT-5 Expansion
Topic: {topic}
Status: {status}
WordCount: {wc}
Flesch: {flesch}
Cost: ${cost} | Tokens: {total}
Slug: {slug}
Done ✅
```

## Next Steps

1. ✅ Jalankan migration SQL: `supabase-article-drafts-migration.sql`
2. ✅ Set environment variables
3. ✅ Test flow: topics → outline → draft → import
4. ✅ Setup Vercel cron untuk weekly topics
5. ✅ Monitor Discord logs

