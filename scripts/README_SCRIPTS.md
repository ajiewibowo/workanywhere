# 🧰 WorkAnywhere.pro – Scripts Registry

Dokumen ini berisi daftar lengkap semua script one-time / maintenance / cron helper di project ini.
Gunanya supaya gampang inget fungsi setiap script, kapan dipakai, dan cara menjalankannya.

---

## 📋 Daftar Isi

- [Job Scrapers](#job-scrapers)
- [ATS Sync](#ats-sync)
- [Enrichment](#enrichment)
- [Logos & Media](#logos--media)
- [Maintenance / Cleanup](#maintenance--cleanup)
- [Company Management](#company-management)
- [SEO & Indexing](#seo--indexing)
- [AI Content](#ai-content)
- [Reporting & Insights](#reporting--insights)
- [Cron Orchestration](#cron-orchestration)
- [Health & Testing](#health--testing)

---

## Job Scrapers

### `scrape-remotive.ts`

**Tujuan:**  
Scrape job listings dari Remotive API dan upsert ke database. Mengambil hingga 200 jobs terbaru dari Remotive.

**Kapan dipakai:**  
- Bagian dari cron rutin harian
- Manual sync untuk update jobs dari Remotive

**Cara menjalankan:**
```bash
npx tsx scripts/scrape-remotive.ts
# atau via npm script:
npm run scrape:remotive
```

**Catatan:**
- Env vars: `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`
- Auto ping Google sitemap setelah sync (production only)
- Skip logo URLs dari remotive.com (biarkan Logo Auto-Fixer handle)

---

### `scrape-remoteok.ts`

**Tujuan:**  
Scrape job listings dari RemoteOK dan upsert ke database.

**Kapan dipakai:**  
- Bagian dari cron rutin harian
- Manual sync untuk update jobs dari RemoteOK

**Cara menjalankan:**
```bash
npx tsx scripts/scrape-remoteok.ts
# atau via npm script:
npm run scrape:remoteok
```

**Catatan:**
- Env vars: `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`
- Auto ping Google sitemap setelah sync (production only)

---

### `scrape-wwr.ts`

**Tujuan:**  
Scrape job listings dari We Work Remotely (WWR) dan upsert ke database.

**Kapan dipakai:**  
- Bagian dari cron rutin harian
- Manual sync untuk update jobs dari WWR

**Cara menjalankan:**
```bash
npx tsx scripts/scrape-wwr.ts
# atau via npm script:
npm run scrape:wwr
```

**Catatan:**
- Env vars: `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`
- Auto ping Google sitemap setelah sync (production only)

---

### `sync-himalayas.ts`

**Tujuan:**  
Sync jobs dari Himalayas job board API.

**Kapan dipakai:**  
- Bagian dari cron rutin harian
- Manual sync untuk update jobs dari Himalayas

**Cara menjalankan:**
```bash
npx tsx scripts/sync-himalayas.ts
# atau via npm script:
npm run sync:himalayas
```

**Catatan:**
- Env vars: `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`

---

## ATS Sync

### `sync-ats.ts`

**Tujuan:**  
Script utama untuk sync jobs dari berbagai ATS (Applicant Tracking Systems): Greenhouse, Lever, Workable, Ashby, dan Jobicy. Script ini membaca konfigurasi dari tabel `ats_companies` dan sync jobs untuk setiap company yang aktif.

**Kapan dipakai:**  
- Bagian dari cron rutin harian (multiple times per day)
- Manual sync untuk update jobs dari ATS companies

**Cara menjalankan:**
```bash
npx tsx scripts/sync-ats.ts
# atau via npm script:
npm run sync:ats
```

**Catatan:**
- ⚠️ **PENTING**: Script ini menggunakan env vars `ATS_MAX_JOBS_PER_COMPANY` (default: 200) dan `ATS_MAX_TOTAL_JOBS_PER_RUN` (default: 200) untuk limit processing
- Env vars: `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`
- Auto ping Google sitemap setelah sync (production only)
- Idempotent: safe to run multiple times
- Update `last_synced_at`, `last_sync_jobs_count`, `last_sync_error` di tabel `ats_companies`
- Mark aggregator jobs sebagai duplicate jika ada matching ATS job

---

### `bootstrap-greenhouse-ats.ts`

**Tujuan:**  
One-time script untuk bootstrap Greenhouse companies ke tabel `ats_companies`. Script ini:
1. Upsert kandidat Greenhouse companies ke `ats_companies`
2. Ping `boards.greenhouse.io/<slug>` untuk cek board-nya hidup apa nggak
3. Update `health_status` + `is_active` di `ats_companies`

**Kapan dipakai:**  
- **One-time only** - untuk initial setup Greenhouse companies
- Manual maintenance kalau perlu tambah Greenhouse companies baru

**Cara menjalankan:**
```bash
SUPABASE_URL=... SUPABASE_SERVICE_KEY=... npx ts-node scripts/bootstrap-greenhouse-ats.ts
```

**Catatan:**
- ⚠️ **PENTING**: Script ini HARUS pakai `SUPABASE_SERVICE_KEY` (bukan `SUPABASE_SERVICE_ROLE_KEY`)
- Env vars: `SUPABASE_URL`, `SUPABASE_SERVICE_KEY`
- Script ini punya hardcoded list Greenhouse candidates (BATCH1, BATCH2, BATCH3)
- Setelah run, companies akan punya `is_active=false` dan `health_status=pending` sampai board ditemukan

---

### `sync-greenhouse.ts`

**Tujuan:**  
Sync jobs dari Greenhouse ATS menggunakan official Job Board API endpoint. Script ini membaca companies dari tabel `companies` dimana `ats_provider = 'greenhouse'` dan `ats_key` tidak null.

**Kapan dipakai:**  
- Bagian dari cron rutin harian
- Manual sync untuk update jobs dari Greenhouse companies

**Cara menjalankan:**
```bash
npx tsx scripts/sync-greenhouse.ts
# atau via npm script:
npm run sync:greenhouse
```

**Catatan:**
- Env vars: `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`
- ⚠️ **DEPRECATED**: Gunakan `sync-ats.ts` sebagai gantinya (lebih comprehensive)

---

### `sync-ashby.ts`

**Tujuan:**  
Sync jobs dari Ashby ATS untuk companies yang sudah dikonfigurasi di `ats_companies` dengan `ats_type = 'ashby'`.

**Kapan dipakai:**  
- Bagian dari cron rutin harian
- Manual sync untuk update jobs dari Ashby companies

**Cara menjalankan:**
```bash
npx tsx scripts/sync-ashby.ts
# atau via npm script:
npm run sync:ashby
```

**Catatan:**
- Env vars: `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`
- ⚠️ **DEPRECATED**: Gunakan `sync-ats.ts` sebagai gantinya (lebih comprehensive)

---

### `sync-recruitee.ts`

**Tujuan:**  
Sync jobs dari Recruitee ATS.

**Kapan dipakai:**  
- Bagian dari cron rutin harian
- Manual sync untuk update jobs dari Recruitee

**Cara menjalankan:**
```bash
npx tsx scripts/sync-recruitee.ts
# atau via npm script:
npm run sync:recruitee
```

**Catatan:**
- Env vars: `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`

---

### `check-ashby-urls.ts`

**Tujuan:**  
Check validity Ashby job URLs dengan melakukan HTTP request ke setiap URL dan update status di database.

**Kapan dipakai:**  
- Manual maintenance untuk validate Ashby URLs
- Debugging kalau ada masalah dengan Ashby job links

**Cara menjalankan:**
```bash
npx tsx scripts/check-ashby-urls.ts
```

**Catatan:**
- Env vars: `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`
- Script ini bisa lama kalau banyak jobs

---

### `check-ashby-urls-worker.ts` (`scripts/workers/check-ashby-urls-worker.ts`)

**Tujuan:**  
Worker script untuk check Ashby URLs (dijalankan di VPS worker). Mirip dengan `check-ashby-urls.ts` tapi dioptimasi untuk worker environment.

**Kapan dipakai:**  
- Dijalankan di VPS worker sebagai cron job
- Manual maintenance untuk validate Ashby URLs

**Cara menjalankan:**
```bash
# Di VPS worker:
cd /opt/workanywhere-worker
npx tsx scripts/workers/check-ashby-urls-worker.ts
```

**Catatan:**
- Env vars: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `DISCORD_WEBHOOK_URL_WORKER`
- ⚠️ **PENTING**: Script ini dijalankan di VPS worker, bukan di lokal

---

### `validate-ashby-from-ats-companies.ts`

**Tujuan:**  
Validate Ashby companies dari tabel `ats_companies` dengan mengecek apakah API endpoint-nya valid.

**Kapan dipakai:**  
- Manual maintenance untuk validate Ashby company configurations
- Debugging kalau ada masalah dengan Ashby sync

**Cara menjalankan:**
```bash
npx tsx scripts/validate-ashby-from-ats-companies.ts
# atau via npm script:
npm run ats:validate-ashby
```

**Catatan:**
- Env vars: `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`

---

### `test-ashby-keys.ts`

**Tujuan:**  
Test script untuk validate Ashby API keys dan endpoints.

**Kapan dipakai:**  
- Testing / debugging Ashby API integration
- Manual validation sebelum add Ashby company ke `ats_companies`

**Cara menjalankan:**
```bash
npx tsx scripts/test-ashby-keys.ts
# atau via npm script:
npm run test:ashby
```

**Catatan:**
- Env vars: `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`
- Script ini untuk testing purposes only

---

## Enrichment

### `enrich.ts`

**Tujuan:**  
CLI script untuk menjalankan enrichment pipeline lengkap: sync non-ATS companies, enrich companies, enrich company domains, sync company logos, recalc open positions, dan ping sitemap.

**Kapan dipakai:**  
- Bagian dari cron rutin harian
- Manual enrichment pipeline

**Cara menjalankan:**
```bash
npx tsx scripts/enrich.ts
# atau via npm script:
npm run enrich
```

**Catatan:**
- Env vars: `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `OPENAI_API_KEY`
- Script ini menjalankan multiple steps secara sequential
- Auto send Discord summary setelah selesai

---

### `enrich-companies.ts`

**Tujuan:**  
Enrich company data menggunakan OpenAI GPT-4o-mini. Script ini mengisi field-field seperti `industry`, `headquarters`, `team_size`, `founded_year`, `remote_policy`, `description`, `culture`, `company_values`, `benefits`, `tagline`, dan `domain`.

**Kapan dipakai:**  
- Bagian dari cron rutin harian (via `enrich.ts`)
- Manual enrichment untuk companies yang belum enriched

**Cara menjalankan:**
```bash
npx tsx scripts/enrich-companies.ts
# atau via npm script:
npm run enrich:companies
```

**Catatan:**
- ⚠️ **PENTING**: Script ini menggunakan OpenAI API dan akan consume credits (~$0.01–$0.03 per batch)
- Env vars: `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `OPENAI_API_KEY`
- Batch size: 10 companies per batch (configurable via `BATCH_SIZE`)
- Max companies per run: 100 (configurable via `MAX_COMPANIES_PER_RUN`)
- Hanya enrich companies yang belum enriched (`enriched_at IS NULL`)
- Auto fetch logo jika domain tersedia dan logo masih kosong
- Idempotent: safe to run multiple times

---

### `enrich-jobs.ts`

**Tujuan:**  
Enrich job data menggunakan OpenAI GPT-4o-mini. Script ini mengisi field `job_summary`, `job_perks`, dan `skills` untuk jobs yang belum enriched.

**Kapan dipakai:**  
- Bagian dari cron rutin harian
- Manual enrichment untuk jobs yang belum enriched

**Cara menjalankan:**
```bash
npx tsx scripts/enrich-jobs.ts
# atau via npm script:
npm run enrich:jobs
```

**Catatan:**
- ⚠️ **PENTING**: Script ini menggunakan OpenAI API dan akan consume credits
- Env vars: `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `OPENAI_API_KEY`
- Batch size: 25 jobs per batch (configurable via `ENRICH_JOBS_BATCH_SIZE`)
- Max jobs per run: 100 (configurable via `ENRICH_JOBS_MAX_PER_RUN`)
- Concurrency: 3 jobs per batch (configurable via `ENRICH_JOBS_CONCURRENCY`)
- Hanya enrich jobs dari sources: remotive, remoteok, wwr, ashby, greenhouse, jobicy
- Idempotent: safe to run multiple times
- Auto ping Google sitemap setelah sync (production only)

---

### `enrich-jobs-cli.ts`

**Tujuan:**  
CLI wrapper untuk `enrich-jobs.ts` dengan opsi untuk filter by source dan custom batch size / time budget.

**Kapan dipakai:**  
- Manual enrichment untuk specific source (e.g., hanya Ashby jobs)
- Testing dengan custom parameters

**Cara menjalankan:**
```bash
# Enrich semua sources:
npx tsx scripts/enrich-jobs-cli.ts

# Enrich hanya Ashby:
npx tsx scripts/enrich-jobs-cli.ts --source=ashby

# Custom batch size dan time budget:
npx tsx scripts/enrich-jobs-cli.ts --source=greenhouse --batchSize=50 --budgetMs=240000

# Via npm scripts:
npm run enrich:ashby
npm run enrich:greenhouse
npm run enrich:jobicy
npm run enrich:remotive
npm run enrich:remoteok
npm run enrich:wwr
npm run enrich:all
```

**Catatan:**
- Env vars: `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `OPENAI_API_KEY`
- Parameters: `--source=<source>`, `--batchSize=<number>`, `--budgetMs=<number>`, `--logPrefix=<string>`

---

### `enrich-company-domains.ts`

**Tujuan:**  
Enrich company domains dengan infer domain dari company URLs (linkedin_url, careers_url, website_url) atau dari company name.

**Kapan dipakai:**  
- Bagian dari cron rutin weekly (via `weekly.ts`)
- Manual enrichment untuk companies yang belum punya domain

**Cara menjalankan:**
```bash
npx tsx scripts/enrich-company-domains.ts
# atau via npm script:
npm run enrich:company-domains
```

**Catatan:**
- Env vars: `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`
- Hanya enrich companies yang belum punya domain atau domain-nya invalid

---

### `enrich-theirstack-companies.ts`

**Tujuan:**  
Enrich companies dari TheirStack data source.

**Kapan dipakai:**  
- Manual enrichment untuk companies dari TheirStack
- One-time backfill

**Cara menjalankan:**
```bash
npx tsx scripts/enrich-theirstack-companies.ts
```

**Catatan:**
- Env vars: `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`

---

## Logos & Media

### `backfill-company-logos.ts`

**Tujuan:**  
Backfill company logos untuk companies yang belum punya logo atau logo-nya perlu di-update. Script ini menggunakan multiple logo sources (Clearbit, Logo.dev, dll).

**Kapan dipakai:**  
- Manual backfill untuk companies yang belum punya logo
- Maintenance untuk update logos yang rusak/expired

**Cara menjalankan:**
```bash
# Default (25 companies, concurrency 5, 4 minutes budget):
npx tsx scripts/backfill-company-logos.ts

# Custom parameters:
npx tsx scripts/backfill-company-logos.ts --limit=50 --concurrency=10 --budgetMs=300000

# Resume dari cursor:
npx tsx scripts/backfill-company-logos.ts --cursor=2024-01-01T00:00:00Z

# Via npm script:
npm run backfill:company-logos
```

**Catatan:**
- Env vars: `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`
- Parameters: `--limit=<number>`, `--concurrency=<number>`, `--budgetMs=<number>`, `--cursor=<timestamp>`
- Script ini menggunakan time budget untuk Vercel cron compatibility
- Auto skip companies yang sudah punya logo yang valid

---

### `sync-company-logos-from-jobs.ts`

**Tujuan:**  
Sync company logos dari job listings. Script ini mengambil logo dari field `company_logo` di jobs dan update ke companies table.

**Kapan dipakai:**  
- Bagian dari cron rutin weekly (via `weekly.ts`)
- Manual sync untuk update logos dari jobs

**Cara menjalankan:**
```bash
npx tsx scripts/sync-company-logos-from-jobs.ts
# atau via npm script:
npm run sync:company-logos
```

**Catatan:**
- Env vars: `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`
- Hanya update logo jika company belum punya logo atau logo-nya dari remotive.com

---

### `refresh-company-logos-cli.ts`

**Tujuan:**  
CLI script untuk refresh company logos dengan custom limit.

**Kapan dipakai:**  
- Manual refresh untuk companies tertentu
- Maintenance untuk update logos yang rusak/expired

**Cara menjalankan:**
```bash
npx tsx scripts/refresh-company-logos-cli.ts
# Custom limit:
npx tsx scripts/refresh-company-logos-cli.ts --limit=200
```

**Catatan:**
- Env vars: `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`
- Parameters: `--limit=<number>` (default: 200)

---

### `retry-company-logos.ts`

**Tujuan:**  
Retry fetching logos untuk companies yang sebelumnya gagal atau perlu di-retry.

**Kapan dipakai:**  
- Manual retry untuk companies yang logo fetch-nya gagal
- Maintenance untuk retry logos yang rusak/expired

**Cara menjalankan:**
```bash
# Default (25 companies, concurrency 5, 4 minutes budget):
npx tsx scripts/retry-company-logos.ts

# Retry specific companies by IDs:
npx tsx scripts/retry-company-logos.ts --ids=uuid1,uuid2,uuid3

# Retry specific companies by names:
npx tsx scripts/retry-company-logos.ts --names=Company1,Company2,Company3

# Custom parameters:
npx tsx scripts/retry-company-logos.ts --limit=50 --concurrency=10 --budgetMs=300000

# Via npm script:
npm run retry:company-logos
```

**Catatan:**
- Env vars: `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`
- Parameters: `--limit=<number>`, `--concurrency=<number>`, `--budgetMs=<number>`, `--ids=<uuid1,uuid2>`, `--names=<Company1,Company2>`

---

## Maintenance / Cleanup

### `cleanup-old-jobs.ts`

**Tujuan:**  
Cleanup jobs yang sudah terlalu lama (default: 180 hari). Script ini hard delete jobs yang `posted_at` lebih lama dari cutoff date.

**Kapan dipakai:**  
- Bagian dari cron rutin harian
- Manual cleanup untuk jobs yang sudah expired

**Cara menjalankan:**
```bash
# Default (180 days):
npx tsx scripts/cleanup-old-jobs.ts

# Custom max age:
npx tsx scripts/cleanup-old-jobs.ts --maxAgeDays=90
```

**Catatan:**
- ⚠️ **PENTING**: Script ini melakukan HARD DELETE - jobs yang dihapus tidak bisa di-recover
- Env vars: `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`
- Parameters: `--maxAgeDays=<number>` (default: 180)
- Safety limit: maksimal 2000 jobs per run
- Hanya delete jobs yang `posted_at` tidak null

---

### `dedup.ts`

**Tujuan:**  
Deduplicate jobs dengan mark aggregator jobs sebagai duplicate jika ada matching ATS job. Matching logic: same company_id + same title (case-insensitive) + same location (case-insensitive).

**Kapan dipakai:**  
- Bagian dari cron rutin harian
- Manual deduplication setelah sync jobs

**Cara menjalankan:**
```bash
npx tsx scripts/dedup.ts
# atau via npm script:
npm run dedup
```

**Catatan:**
- Env vars: `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`
- Script ini mark aggregator jobs dengan `is_duplicate_of_ats=true` jika ada matching ATS job
- Juga cleanup stale duplicate flags (reset flag jika matching ATS job sudah tidak ada)

---

### `cleanup-himalayas.ts`

**Tujuan:**  
Cleanup jobs dari Himalayas source yang sudah expired atau invalid.

**Kapan dipakai:**  
- Manual maintenance untuk cleanup Himalayas jobs
- Bagian dari cron rutin (jika diperlukan)

**Cara menjalankan:**
```bash
npx tsx scripts/cleanup-himalayas.ts
# atau via npm script:
npm run cleanup:himalayas
```

**Catatan:**
- Env vars: `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`

---

## Company Management

### `sync-non-ats-companies-from-jobs.ts`

**Tujuan:**  
Sync companies dari non-ATS jobs. Script ini membuat company records untuk companies yang belum ada di database berdasarkan job listings.

**Kapan dipakai:**  
- Bagian dari cron rutin harian (via `enrich.ts`)
- Manual sync untuk backfill companies dari jobs

**Cara menjalankan:**
```bash
npx tsx scripts/sync-non-ats-companies-from-jobs.ts
```

**Catatan:**
- Env vars: `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`
- Hanya sync companies dari non-ATS jobs (aggregator sources)

---

### `sync-remoteok-companies-from-jobs.ts`

**Tujuan:**  
Sync companies dari RemoteOK jobs.

**Kapan dipakai:**  
- Manual sync untuk backfill companies dari RemoteOK jobs
- Maintenance untuk update company data dari RemoteOK

**Cara menjalankan:**
```bash
npx tsx scripts/sync-remoteok-companies-from-jobs.ts
# atau via npm script:
npm run sync:remoteok-companies
```

**Catatan:**
- Env vars: `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`

---

### `sync-remotive-companies-from-jobs.ts`

**Tujuan:**  
Sync companies dari Remotive jobs.

**Kapan dipakai:**  
- Manual sync untuk backfill companies dari Remotive jobs
- Maintenance untuk update company data dari Remotive

**Cara menjalankan:**
```bash
npx tsx scripts/sync-remotive-companies-from-jobs.ts
# atau via npm script:
npm run sync:remotive-companies
```

**Catatan:**
- Env vars: `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`

---

### `sync-wwr-companies-from-jobs.ts`

**Tujuan:**  
Sync companies dari We Work Remotely (WWR) jobs.

**Kapan dipakai:**  
- Manual sync untuk backfill companies dari WWR jobs
- Maintenance untuk update company data dari WWR

**Cara menjalankan:**
```bash
npx tsx scripts/sync-wwr-companies-from-jobs.ts
# atau via npm script:
npm run sync:wwr-companies
```

**Catatan:**
- Env vars: `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`

---

### `sync-company-job-count.ts`

**Tujuan:**  
Sync `open_positions_count` untuk setiap company berdasarkan jumlah active jobs di database.

**Kapan dipakai:**  
- Bagian dari cron rutin harian
- Manual sync untuk update job counts

**Cara menjalankan:**
```bash
npx tsx scripts/sync-company-job-count.ts
# atau via npm script:
npm run sync:company-job-count
```

**Catatan:**
- Env vars: `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`
- Count hanya active jobs (tidak termasuk duplicates)

---

### `recalc-company-insights.ts`

**Tujuan:**  
Recalculate company insights (hiring status, job trends, dll) untuk companies. Script ini bisa run untuk single company atau batch.

**Kapan dipakai:**  
- Bagian dari cron rutin harian
- Manual recalculation untuk specific company atau batch

**Cara menjalankan:**
```bash
# Single company:
npx tsx scripts/recalc-company-insights.ts --companyId=<uuid>

# Batch mode (default: 50 companies):
npx tsx scripts/recalc-company-insights.ts --limit=50 --offset=0

# Via npm script:
npm run recalc:company-insights
```

**Catatan:**
- Env vars: `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`
- Parameters: `--companyId=<uuid>`, `--limit=<number>` (default: 50), `--offset=<number>` (default: 0)

---

### `recalc-open-positions.ts`

**Tujuan:**  
Recalculate `open_positions_count` untuk companies berdasarkan active jobs.

**Kapan dipakai:**  
- Bagian dari cron rutin harian
- Manual recalculation untuk update job counts

**Cara menjalankan:**
```bash
npx tsx scripts/recalc-open-positions.ts
# atau via npm script:
npm run recalc:open-positions
```

**Catatan:**
- Env vars: `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`

---

## SEO & Indexing

### `seo-weekly.ts`

**Tujuan:**  
Weekly SEO checks dan metrics collection. Script ini menjalankan canonical checks, SEO health checks, dan collect metrics (jobs, companies, index reports).

**Kapan dipakai:**  
- Bagian dari cron rutin weekly
- Manual SEO audit

**Cara menjalankan:**
```bash
npx tsx scripts/seo-weekly.ts
```

**Catatan:**
- Env vars: `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`
- Script ini check canonical URLs, SEO health, dan collect metrics
- Auto send Discord report dengan summary

---

### `seo-health-check.ts`

**Tujuan:**  
Check SEO health untuk job dan company pages. Script ini validate meta tags, titles, descriptions, dll.

**Kapan dipakai:**  
- Manual SEO audit
- Debugging SEO issues

**Cara menjalankan:**
```bash
npx tsx scripts/seo-health-check.ts
# atau via npm script:
npm run seo:health
```

**Catatan:**
- Env vars: `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`

---

### `verify-canonical.ts`

**Tujuan:**  
Verify canonical URLs untuk job dan company pages.

**Kapan dipakai:**  
- Manual SEO audit
- Debugging canonical URL issues

**Cara menjalankan:**
```bash
npx tsx scripts/verify-canonical.ts
# atau via npm script:
npm run verify:canonical
```

**Catatan:**
- Env vars: `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`

---

### `check-index-status.ts`

**Tujuan:**  
Check Google Search Console index status untuk pages. Script ini bisa run dalam mode priority (high-priority pages only) atau full (all pages).

**Kapan dipakai:**  
- Manual index status check
- Debugging indexing issues

**Cara menjalankan:**
```bash
# Priority mode (default):
npx tsx scripts/check-index-status.ts --mode=priority

# Full mode:
npx tsx scripts/check-index-status.ts --mode=full

# Custom offset dan limit:
npx tsx scripts/check-index-status.ts --mode=priority --offset=0 --limit=20

# Via npm script:
npm run check:index-status
```

**Catatan:**
- Env vars: `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `GOOGLE_SEARCH_CONSOLE_API_KEY` (jika menggunakan Google Search Console API)
- Parameters: `--mode=<priority|full>` (default: priority), `--offset=<number>` (default: 0), `--limit=<number>` (default: 20)

---

## AI Content

### `ai-articles.ts`

**Tujuan:**  
Generate AI articles menggunakan OpenAI GPT. Script ini:
1. Get most frequent topic dari last 7 days (atau use provided topic)
2. Get jobs untuk topic tersebut
3. Generate article menggunakan AI
4. Quality gate (word count, Flesch score, similarity check)
5. Insert ke database jika passed quality gate

**Kapan dipakai:**  
- Bagian dari cron rutin harian
- Manual article generation untuk specific topic

**Cara menjalankan:**
```bash
# Auto topic (most frequent dari last 7 days):
npx tsx scripts/ai-articles.ts

# Specific topic:
npx tsx scripts/ai-articles.ts --topic="remote-work"

# Dry-run (no insert):
npx tsx scripts/ai-articles.ts --dry

# Debug mode:
npx tsx scripts/ai-articles.ts --debug
```

**Catatan:**
- ⚠️ **PENTING**: Script ini menggunakan OpenAI API dan akan consume credits (~$0.10–$0.50 per article)
- Env vars: `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `OPENAI_API_KEY`, `PLAUSIBLE_API_KEY` (optional, untuk tracking)
- Parameters: `--topic=<topic>`, `--dry`, `--debug`
- Quality gate: minWordCount=1200, maxWordCount=2000, minFlesch=55, maxFlesch=70, maxSimilarity=0.6
- Auto ping sitemap dan send Plausible event jika published

---

## Reporting & Insights

### `insights-weekly-digest.ts`

**Tujuan:**  
Generate weekly insights digest dan kirim ke Discord. Script ini collect metrics dari last 7 days (visitors, job clicks, CTR, top sources, dll) dan generate AI narrative.

**Kapan dipakai:**  
- Bagian dari cron rutin weekly
- Manual weekly report

**Cara menjalankan:**
```bash
npx tsx scripts/insights-weekly-digest.ts
```

**Catatan:**
- Env vars: `DISCORD_INSIGHTS_WEBHOOK_URL` atau `DISCORD_WEBHOOK_URL`
- Script ini menggunakan Plausible Analytics untuk metrics
- Auto generate AI narrative untuk insights

---

### `discord-daily-report.ts`

**Tujuan:**  
Send daily report ke Discord dengan summary metrics dan activities.

**Kapan dipakai:**  
- Bagian dari cron rutin harian
- Manual daily report

**Cara menjalankan:**
```bash
npx tsx scripts/discord-daily-report.ts
# atau via npm script:
npm run discord:daily-report
```

**Catatan:**
- Env vars: `DISCORD_WEBHOOK_URL` atau `DISCORD_WEBHOOK_AI_ARTICLES`

---

### `post-discord-all-jobs.ts`

**Tujuan:**  
Post all jobs ke Discord channel (untuk testing atau manual posting).

**Kapan dipakai:**  
- Manual posting untuk testing
- One-time job posting ke Discord

**Cara menjalankan:**
```bash
npx tsx scripts/post-discord-all-jobs.ts
# atau via npm script:
npm run discord:all-jobs
```

**Catatan:**
- ⚠️ **PENTING**: Script ini akan post SEMUA jobs ke Discord - gunakan dengan hati-hati
- Env vars: `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `DISCORD_WEBHOOK_URL`

---

## Cron Orchestration

### `daily.ts`

**Tujuan:**  
Daily cron orchestration script. Saat ini hanya lightweight heartbeat (NOOP) karena heavy pipeline sudah dipindah ke granular cron routes.

**Kapan dipakai:**  
- Bagian dari cron rutin harian (Vercel cron atau VPS cron)
- Manual daily cron trigger

**Cara menjalankan:**
```bash
npx tsx scripts/daily.ts
# atau via npm script:
npm run daily
```

**Catatan:**
- Env vars: `DISCORD_WEBHOOK_URL` (untuk logging)
- Script ini sekarang hanya heartbeat - heavy work dilakukan oleh granular cron routes di `/app/api/cron/`

---

### `weekly.ts`

**Tujuan:**  
Weekly cron orchestration script. Script ini menjalankan: enrich company domains, sync company logos, dan send weekly summary.

**Kapan dipakai:**  
- Bagian dari cron rutin weekly (Vercel cron atau VPS cron)
- Manual weekly cron trigger

**Cara menjalankan:**
```bash
npx tsx scripts/weekly.ts
# atau via npm script:
npm run weekly
```

**Catatan:**
- Env vars: `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `DISCORD_WEBHOOK_AI_ARTICLES`
- Script ini menjalankan multiple steps secara sequential
- Auto send Discord summary dengan weekly metrics

---

## Health & Testing

### `health.ts`

**Tujuan:**  
Health check script untuk validate system health. Script ini check: Supabase connection, sitemap availability, dan environment variables.

**Kapan dipakai:**  
- Bagian dari cron rutin harian
- Manual health check
- Monitoring / alerting

**Cara menjalankan:**
```bash
npx tsx scripts/health.ts
# atau via npm script:
npm run health
```

**Catatan:**
- Env vars: `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `DISCORD_WEBHOOK_URL`, `OPENAI_API_KEY`
- Script ini exit dengan code 1 jika ada check yang failed
- Auto send Discord report dengan health status

---

### `test-ashby-keys.ts`

**Tujuan:**  
Test script untuk validate Ashby API keys dan endpoints.

**Kapan dipakai:**  
- Testing / debugging Ashby API integration
- Manual validation sebelum add Ashby company

**Cara menjalankan:**
```bash
npx tsx scripts/test-ashby-keys.ts
# atau via npm script:
npm run test:ashby
```

**Catatan:**
- Env vars: `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`
- Script ini untuk testing purposes only

---

### `test-domain-utils.ts`

**Tujuan:**  
Test script untuk validate domain utility functions.

**Kapan dipakai:**  
- Testing / debugging domain parsing logic
- Manual validation domain utilities

**Cara menjalankan:**
```bash
npx tsx scripts/test-domain-utils.ts
```

**Catatan:**
- Script ini untuk testing purposes only

---

### `test-logo-enrichment.ts`

**Tujuan:**  
Test script untuk validate logo enrichment logic.

**Kapan dipakai:**  
- Testing / debugging logo fetching logic
- Manual validation logo enrichment

**Cara menjalankan:**
```bash
npx tsx scripts/test-logo-enrichment.ts
```

**Catatan:**
- Script ini untuk testing purposes only

---

### `test-logo-fallback-flow.ts`

**Tujuan:**  
Test script untuk validate logo fallback flow.

**Kapan dipakai:**  
- Testing / debugging logo fallback logic
- Manual validation logo fallback

**Cara menjalankan:**
```bash
npx tsx scripts/test-logo-fallback-flow.ts
```

**Catatan:**
- Script ini untuk testing purposes only

---

### `test-generated-logos.ts`

**Tujuan:**  
Test script untuk validate generated logo logic.

**Kapan dipakai:**  
- Testing / debugging generated logo logic
- Manual validation generated logos

**Cara menjalankan:**
```bash
npx tsx scripts/test-generated-logos.ts
```

**Catatan:**
- Script ini untuk testing purposes only

---

### `test-retry-no-domain.ts`

**Tujuan:**  
Test script untuk validate retry logic untuk companies tanpa domain.

**Kapan dipakai:**  
- Testing / debugging retry logic
- Manual validation retry flow

**Cara menjalankan:**
```bash
npx tsx scripts/test-retry-no-domain.ts
```

**Catatan:**
- Script ini untuk testing purposes only

---

### `demo-generated-logo.ts`

**Tujuan:**  
Demo script untuk test generated logo functionality.

**Kapan dipakai:**  
- Testing / demo generated logo feature
- Manual validation generated logo

**Cara menjalankan:**
```bash
npx tsx scripts/demo-generated-logo.ts
```

**Catatan:**
- Script ini untuk testing / demo purposes only

---

### `scrape-example.ts`

**Tujuan:**  
Example / template script untuk job scraping.

**Kapan dipakai:**  
- Template untuk create new scraper
- Testing scraping logic

**Cara menjalankan:**
```bash
npx tsx scripts/scrape-example.ts
```

**Catatan:**
- Script ini untuk example / template purposes only

---

## Shell Scripts

### `insights-weekly-digest-cron.sh` (`scripts/insights-weekly-digest-cron.sh`)

**Tujuan:**  
Shell script wrapper untuk `insights-weekly-digest.ts` yang dijalankan di VPS cron.

**Kapan dipakai:**  
- Dijalankan di VPS cron sebagai weekly job
- Manual weekly insights digest

**Cara menjalankan:**
```bash
# Di VPS:
cd /opt/workanywhere-worker
bash scripts/insights-weekly-digest-cron.sh
```

**Catatan:**
- ⚠️ **PENTING**: Script ini dijalankan di VPS worker, bukan di lokal
- Script ini setup environment dan run `insights-weekly-digest.ts`

---

### `enrich-all.sh` (`scripts/shell/enrich-all.sh`)

**Tujuan:**  
Shell script untuk run enrichment pipeline lengkap.

**Kapan dipakai:**  
- Manual enrichment pipeline
- VPS cron job untuk enrichment

**Cara menjalankan:**
```bash
bash scripts/shell/enrich-all.sh
```

**Catatan:**
- Script ini run multiple enrichment scripts secara sequential

---

## SQL Scripts

### `clean-remotive-logos.sql` (`scripts/sql/clean-remotive-logos.sql`)

**Tujuan:**  
SQL script untuk cleanup Remotive logo URLs dari database.

**Kapan dipakai:**  
- Manual cleanup untuk remove Remotive logo URLs
- One-time maintenance

**Cara menjalankan:**
```bash
# Run di Supabase SQL Editor atau via psql:
psql $DATABASE_URL -f scripts/sql/clean-remotive-logos.sql
```

**Catatan:**
- ⚠️ **PENTING**: Script ini melakukan UPDATE ke database - backup dulu sebelum run
- Script ini remove logo URLs yang mengandung "remotive.com"

---

## 📝 Catatan Umum

### Environment Variables

Semua script memerlukan environment variables berikut (kecuali disebutkan lain):

- `NEXT_PUBLIC_SUPABASE_URL` - Supabase project URL
- `SUPABASE_SERVICE_ROLE_KEY` - Supabase service role key (untuk bypass RLS)
- `DISCORD_WEBHOOK_URL` - Discord webhook untuk logging (optional, tapi recommended)

Script yang menggunakan OpenAI juga memerlukan:
- `OPENAI_API_KEY` - OpenAI API key

### Running Scripts

Kebanyakan script bisa dijalankan dengan:
```bash
npx tsx scripts/<script-name>.ts
```

Atau via npm scripts yang sudah didefinisikan di `package.json`:
```bash
npm run <script-alias>
```

### Safety Warnings

Script berikut melakukan destructive operations dan harus digunakan dengan hati-hati:

- ⚠️ `cleanup-old-jobs.ts` - Hard delete jobs (tidak bisa di-recover)
- ⚠️ `post-discord-all-jobs.ts` - Post semua jobs ke Discord (bisa spam)
- ⚠️ `bootstrap-greenhouse-ats.ts` - Upsert banyak companies sekaligus

### Production vs Development

Beberapa script memiliki behavior berbeda di production:
- Auto ping Google sitemap setelah sync (production only)
- Different logging levels
- Different rate limiting

Pastikan set `NODE_ENV=production` jika run di production environment.

---

**Last Updated:** 2025-01-XX  
**Maintained by:** WorkAnywhere.pro Team

---

## VPS Worker & Cron (Hetzner)

> ⚠️ Catatan: Script di bawah **TIDAK ada di repo ini**.  
> Mereka hidup di VPS: `/opt/workanywhere-worker/` dan hanya bisa diedit dari server.

### `refresh-company-logos-cron.sh` (`/opt/workanywhere-worker/refresh-company-logos-cron.sh`)

**Tujuan:**  
Wrapper cron di VPS untuk menjalankan `scripts/retry-company-logos.ts` (atau varian refresh) dalam mode production, dengan logging ke folder `/opt/workanywhere-worker/logs`.

**Kapan dipakai:**  
- Jalan otomatis via cron di VPS (misal 1x per hari)
- Bisa dipanggil manual untuk nge-fix logo yang gelap / hilang

**Cara menjalankan (di VPS):**
```bash
cd /opt/workanywhere-worker/workanywhere
bash /opt/workanywhere-worker/refresh-company-logos-cron.sh
Catatan:

Biasanya isi script:

cd /opt/workanywhere-worker/workanywhere

export NODE_ENV=production

panggil npx tsx scripts/refresh-company-logos-cli.ts atau sejenisnya

redirect output ke LOG_DIR=/opt/workanywhere-worker/logs

Dicek/log di Discord lewat Webhook worker (kalau sudah dikonfigurasi).

retry-company-logos-cron.sh (/opt/workanywhere-worker/retry-company-logos-cron.sh)
Tujuan:
Retry logo untuk companies yang statusnya pending/error (bukan refresh massal). Biasanya pakai scripts/retry-company-logos.ts.

Kapan dipakai:

Jalan otomatis via cron (misalnya seminggu sekali)

Manual kalau habis import banyak company terus banyak logo yang gagal fetch

Cara menjalankan (di VPS):

bash
Copy code
cd /opt/workanywhere-worker/workanywhere
bash /opt/workanywhere-worker/retry-company-logos-cron.sh
Catatan:

Struktur mirip refresh-company-logos-cron.sh tapi target script-nya retry-company-logos.ts.

Aman di-run berkali-kali karena cuma nyentuh rows yang statusnya masih perlu di-retry.

check-ashby-urls-worker.ts (via VPS cron)
Tujuan:
Worker versi check-ashby-urls yang jalan di VPS untuk validasi URL Ashby (HTTP 200 vs 404, dsb), supaya nggak kebentur limit Vercel.

Lokasi kode:
/opt/workanywhere-worker/workanywhere/scripts/workers/check-ashby-urls-worker.ts (mirror dari repo ini).

Kapan dipakai:

Jalan via cron di VPS (misalnya 1–2x per hari)

Manual kalau mau audit massal Ashby URLs

Cara menjalankan (di VPS):

bash
Copy code
cd /opt/workanywhere-worker/workanywhere
npx tsx scripts/workers/check-ashby-urls-worker.ts
Catatan:

Pakai env: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, DISCORD_WEBHOOK_URL_WORKER.

Biasanya dibungkus lagi oleh cron entry di /etc/crontab atau crontab -e.

Cron entries (server-level)
Lokasi konfigurasi cron (umum):

crontab -e (user-level)

atau /etc/crontab / /etc/cron.d/workanywhere (kalau pakai file khusus)

Contoh pola cron (bisa disesuaikan dengan setup di server):

cron
Copy code
# Refresh company logos tiap malam jam 01:30
30 1 * * * root /opt/workanywhere-worker/refresh-company-logos-cron.sh >> /opt/workanywhere-worker/logs/refresh-company-logos-cron.log 2>&1

# Retry logo yang gagal tiap Minggu jam 02:00
0 2 * * 0 root /opt/workanywhere-worker/retry-company-logos-cron.sh >> /opt/workanywhere-worker/logs/retry-company-logos-cron.log 2>&1

# Cek Ashby URLs tiap pagi jam 03:00
0 3 * * * root cd /opt/workanywhere-worker/workanywhere && npx tsx scripts/workers/check-ashby-urls-worker.ts >> /opt/workanywhere-worker/logs/check-ashby-urls.log 2>&1
Catatan umum VPS worker:

Root folder project: /opt/workanywhere-worker/workanywhere

Logs: /opt/workanywhere-worker/logs

Semua script worker sebaiknya:

cd dulu ke folder project

set NODE_ENV=production

log ke file + Discord

✏️ Tips: Kalau nanti lo bikin cron .sh baru di VPS (misalnya sync-ats-cron.sh), tambahin 1 sub-section baru di sini dengan format yang sama:

Nama file + path

Tujuan

Kapan dipakai

Cara menjalankan

Catatan/env penting

---

## 🖥️ Server-level Crontab (Hetzner Worker)

> Lokasi: `crontab -l` pada VPS worker (user: root)  
> Semua entry ini berjalan di folder `/opt/workanywhere-worker/` dan biasanya membungkus script TypeScript di repo (`scripts/*.ts`) dengan shell wrapper (`*.sh`).

### 📌 Konvensi Umum

- Zona waktu cron: `CRON_TZ=UTC`
- Root project: `/opt/workanywhere-worker/workanywhere`
- Shell wrapper: `/opt/workanywhere-worker/*.sh`
- Log folder: `/opt/workanywhere-worker/logs`
- Mayoritas `.sh` script:
  - `cd /opt/workanywhere-worker/workanywhere`
  - `export NODE_ENV=production`
  - jalankan `pnpm` / `npx tsx ...`
  - redirect output ke file log dan/atau Discord

---

### 1. Ingestion – 4x sehari (00:00, 06:00, 12:00, 18:00 UTC)

**Tujuan:**  
Pipeline utama untuk tarik semua jobs dari aggregator & ATS, lalu dedup, enrich, dan health-check.

**Cron block:**
```cron
# =========================================================
#  INGESTION – 4x SEHARI (00:00, 06:00, 12:00, 18:00 UTC)
#  Remotive / RemoteOK / WWR / ATS / Ashby
# =========================================================

# --- Window 1: 00:00 UTC ---
0 0 * * *   /opt/workanywhere-worker/sync-remotive-cron.sh
5 0 * * *   /opt/workanywhere-worker/sync-remoteok-cron.sh
10 0 * * *  /opt/workanywhere-worker/sync-wwr-cron.sh
15 0 * * *  /opt/workanywhere-worker/sync-ats-cron.sh
20 0 * * *  /opt/workanywhere-worker/sync-ashby-cron.sh
30 0 * * *  /opt/workanywhere-worker/dedup-cron.sh
40 0 * * *  /opt/workanywhere-worker/enrich-jobs-cron.sh   # npm run enrich:all
50 0 * * *  /opt/workanywhere-worker/health-cron.sh

# --- Window 2: 06:00 UTC ---
0 6 * * *   /opt/workanywhere-worker/sync-remotive-cron.sh
5 6 * * *   /opt/workanywhere-worker/sync-remoteok-cron.sh
10 6 * * *  /opt/workanywhere-worker/sync-wwr-cron.sh
15 6 * * *  /opt/workanywhere-worker/sync-ats-cron.sh
20 6 * * *  /opt/workanywhere-worker/sync-ashby-cron.sh
30 6 * * *  /opt/workanywhere-worker/dedup-cron.sh
40 6 * * *  /opt/workanywhere-worker/enrich-jobs-cron.sh
50 6 * * *  /opt/workanywhere-worker/health-cron.sh

# --- Window 3: 12:00 UTC ---
0 12 * * *  /opt/workanywhere-worker/sync-remotive-cron.sh
5 12 * * *  /opt/workanywhere-worker/sync-remoteok-cron.sh
10 12 * * * /opt/workanywhere-worker/sync-wwr-cron.sh
15 12 * * * /opt/workanywhere-worker/sync-ats-cron.sh
20 12 * * * /opt/workanywhere-worker/sync-ashby-cron.sh
30 12 * * * /opt/workanywhere-worker/dedup-cron.sh
40 12 * * * /opt/workanywhere-worker/enrich-jobs-cron.sh
50 12 * * * /opt/workanywhere-worker/health-cron.sh

# --- Window 4: 18:00 UTC ---
0 18 * * *  /opt/workanywhere-worker/sync-remotive-cron.sh
5 18 * * *  /opt/workanywhere-worker/sync-remoteok-cron.sh
10 18 * * * /opt/workanywhere-worker/sync-wwr-cron.sh
15 18 * * * /opt/workanywhere-worker/sync-ats-cron.sh
20 18 * * * /opt/workanywhere-worker/sync-ashby-cron.sh
30 18 * * * /opt/workanywhere-worker/dedup-cron.sh
40 18 * * * /opt/workanywhere-worker/enrich-jobs-cron.sh
50 18 * * * /opt/workanywhere-worker/health-cron.sh
Urutan pipeline per window:

sync-remotive-cron.sh – wrapper untuk scripts/scrape-remotive.ts

sync-remoteok-cron.sh – wrapper untuk scripts/scrape-remoteok.ts

sync-wwr-cron.sh – wrapper untuk scripts/scrape-wwr.ts

sync-ats-cron.sh – wrapper untuk scripts/sync-ats.ts (Greenhouse, Ashby, dsb)

sync-ashby-cron.sh – wrapper legacy untuk scripts/sync-ashby.ts

dedup-cron.sh – wrapper untuk scripts/dedup.ts

enrich-jobs-cron.sh – wrapper untuk scripts/enrich-jobs-cli.ts

health-cron.sh – wrapper untuk scripts/health.ts (supabase, sitemap, env)

🔎 Catatan:
sync-ashby-cron.sh bersifat legacy dan rencananya akan dinonaktifkan setelah semua Ashby companies termigrasi penuh ke ats_companies dan di-handle oleh sync-ats.ts.

2. Daily Heavy Enrichment & Logos (01:00 UTC)
Tujuan:
Enrichment yang lebih berat (company-level, domains, logos, recalc positions) dikelompokkan di jendela khusus.

cron
Copy code
# Enrichment orchestrator:
# - enrich-companies
# - enrich-company-domains
# - sync-company-logos
# - recalc-open-positions
# - ping-sitemap
0 1 * * *   /opt/workanywhere-worker/enrich-cron.sh

# Retry company logos (backfill missed logos, very light sekarang)
30 1 * * *  /opt/workanywhere-worker/retry-company-logos-cron.sh
3. Index Status & Daily Report (02:00 UTC)
Tujuan:
SEO indexing + daily ops summary ke Discord.

cron
Copy code
# Google Search Console – priority index status check
0 2 * * *   /opt/workanywhere-worker/check-index-status-cron.sh

# Discord daily report (ringkasan cron, metrics, dll)
10 2 * * *  /opt/workanywhere-worker/discord-daily-report-cron.sh
4. AI Articles (03:00 UTC)
cron
Copy code
# AI blog / AI articles generator
0 3 * * *   /opt/workanywhere-worker/ai-articles-cron.sh
5. Daily Meta Cron (04:00 UTC)
cron
Copy code
# Daily housekeeping / meta tasks (sesuai isi /api/cron/daily)
0 4 * * *   /opt/workanywhere-worker/daily-cron.sh
6. Weekly Cron (housekeeping + SEO)
cron
Copy code
# Weekly summary / housekeeping
0 4 * * 0   /opt/workanywhere-worker/weekly-cron.sh

# Cleanup old jobs (hapus job kadaluarsa)
30 4 * * 0  /opt/workanywhere-worker/cleanup-old-jobs-cron.sh

# SEO weekly (GSC metrics, canonical, dll)
0 5 * * 0   /opt/workanywhere-worker/seo-weekly-cron.sh

# Weekly AI Insights Digest → setiap Senin 09:00 UTC
0 9 * * MON /opt/workanywhere-worker/insights-weekly-digest-cron.sh
7. Company Insights (batch, 2x seminggu)
cron
Copy code
# Recalc company insights batch (misal Senin & Kamis)
30 5 * * 1,4  /opt/workanywhere-worker/recalc-company-insights-cron.sh
8. Discord Job Feed – ALL JOBS
cron
Copy code
# DISCORD JOB FEED – ALL JOBS (TIAP 15 MENIT)
*/15 * * * * cd /opt/workanywhere-worker/workanywhere && pnpm discord:all-jobs >> /opt/workanywhere-worker/logs/discord-all-jobs.log 2>&1
9. Logos & Ashby URL Checks
cron
Copy code
# Auto-fix company logos (favicon / remotive / SVG) – daily
40 1 * * *  /opt/workanywhere-worker/refresh-company-logos-cron.sh

# Check Ashby URLs dua kali sehari
0 1,13 * * *   /opt/workanywhere-worker/check-ashby-urls-cron.sh
10. Manual / Ops-only (tidak dijadwalkan)
Hanya dijalankan manual jika perlu, tidak ada entry cron:

/opt/workanywhere-worker/backfill-company-logos-cron.sh

Wrapper spesifik lain (misalnya recalc satu company, dsb)

Catatan restore:
Jika pindah VPS atau setup ulang server:

Clone repo ke /opt/workanywhere-worker/workanywhere

Restore .env worker

Copy semua .sh helper ke /opt/workanywhere-worker/

Set crontab -e dengan blok di atas

Pastikan folder logs ada: mkdir -p /opt/workanywhere-worker/logs