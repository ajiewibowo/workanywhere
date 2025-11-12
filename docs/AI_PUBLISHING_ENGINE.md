# AI Publishing Engine - Finalisasi

## Overview

Sistem autopublish artikel AI untuk WorkAnywhere.pro sudah difinalisasi dan siap untuk production.

## Struktur File

### Core Functions
- `/lib/ai/generateArticle.ts` - Fungsi utama `generateArticle()` yang menghasilkan artikel
- `/lib/content/qualityGate.ts` - Quality gate dengan auto-revise logic
- `/lib/repos/jobsRepo.ts` - `getMostFrequentTopicLast7Days()` untuk mendapatkan topik dari jobs
- `/lib/repos/articlesRepo.ts` - CRUD operations untuk articles table

### API Endpoints
- `/app/api/cron/ai-articles/route.ts` - Cron endpoint utama
- `/app/sitemap-blog/route.ts` - Sitemap generator untuk blog articles

### Blog Pages
- `/app/blog/page.tsx` - Listing page untuk semua artikel
- `/app/blog/[slug]/page.tsx` - Detail page untuk artikel individual

## Alur Kerja

```
1. Cron Trigger (daily at 5 AM UTC)
   ↓
2. Get Topic (dari jobs table - most frequent last 7 days)
   ↓
3. Generate Article (generateArticle())
   ↓
4. Quality Gate Check
   - wordCount >= 1000
   - 55 <= flesch <= 75
   - similarity < 0.6
   ↓
5. Auto-Revise (jika gagal, sekali saja)
   ↓
6. Save to Database
   - status: "published" (jika lolos) atau "failed" (jika gagal)
   ↓
7. Update Sitemap (jika published)
   ↓
8. Discord Log + Plausible Event
```

## Database Schema

Table: `articles`
- `id` (uuid)
- `slug` (text, unique)
- `title` (text)
- `excerpt` (text)
- `content_md` (text) - markdown content
- `topic` (text)
- `published` (boolean) - NEW
- `word_count` (integer) - NEW
- `flesch` (numeric) - NEW
- `published_at` (timestamptz)
- `created_at` (timestamptz)

**Migration**: Jalankan `supabase-articles-add-columns-migration.sql` untuk menambahkan kolom baru.

## Testing

### Local Test
```bash
# Dry run dengan debug
GET /api/cron/ai-articles?topic=react&dry=1&secret=SECRET&debug=1

# Test dengan topic spesifik
GET /api/cron/ai-articles?topic=salesforce&secret=SECRET
```

### Production Cron
Scheduled di `vercel.json`:
- Path: `/api/cron/ai-articles?secret=my-super-secret-cron-token-93dkf02`
- Schedule: `0 5 * * *` (daily at 5 AM UTC)

## Quality Metrics

- **Word Count**: Minimum 1000 words
- **Flesch Reading Ease**: 55-75 (target: readable untuk umum)
- **Similarity**: < 0.6 (vs 5 artikel terakhir)

## Logging

### Discord
Logs dikirim ke Discord webhook dengan format:
```
Status: DONE/FAILED
Topic: <topic>
Word Count: <wc>
Flesch: <flesch>
Similarity: <sim>
Duration: <durationSec>s
```

### Plausible
Event `ai_article_published` dikirim ketika artikel berhasil dipublish dengan props:
- topic
- wordCount
- flesch

## Next Steps

1. ✅ Jalankan migration SQL untuk menambahkan kolom baru
2. ✅ Set environment variables:
   - `CRON_SECRET`
   - `DISCORD_WEBHOOK_URL` (optional)
   - `PLAUSIBLE_API_KEY` (optional)
3. ✅ Test endpoint dengan dry run
4. ✅ Monitor Discord logs untuk hasil pertama
5. ✅ Verifikasi artikel muncul di `/blog` dan sitemap

## Notes

- Artikel yang gagal quality gate tetap disimpan dengan `published=false`
- Sitemap otomatis regenerate saat ada request (dengan cache 1 jam)
- Topic diambil otomatis dari jobs table jika tidak di-spesifikasi via query param

