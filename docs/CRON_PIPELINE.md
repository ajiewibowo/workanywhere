# CRON Pipeline – WorkAnywhere.pro

## 🧭 Overview

- WorkAnywhere.pro pakai dua jenis cron pipeline:
  - **Daily pipeline** → scraping + enrichment penuh, jalan tiap hari.
  - **Weekly pipeline** → maintenance ringan untuk domain & logo, jalan tiap minggu.

- Kedua pipeline dipanggil lewat HTTP endpoint:
  - Daily: `GET /api/cron/daily`
  - Weekly: `GET /api/cron/weekly`
  - Keduanya butuh token `CRON_SECRET`.

## ⚙️ Daily Pipeline (/api/cron/daily)

**Schedule (UTC):**
- `0 6 * * *` → 06:00 UTC setiap hari (sekitar 13:00 WIB)

**Steps (urutan eksekusi):**

1. **scrape-remotive**
   - Ambil 200+ remote jobs dari Remotive API.
   - Normalize dan upsert ke tabel `jobs`.

2. **scrape-remoteok**
   - Ambil remote jobs dari RemoteOK API.
   - Normalize dan upsert ke `jobs` (dengan dedupe by slug).
   - Error ringan seperti duplicate slug hanya di-log.

3. **sync-himalayas**
   - Fetch jobs dari Himalayas RSS feed (`https://himalayas.app/jobs/rss`).
   - Parse menggunakan `rss-parser` dan normalize ke bentuk yang konsisten dengan Remotive/RemoteOK.
   - Upsert ke tabel `jobs` dengan `source = 'himalayas'`.
   - Hindari duplikat menggunakan `checksum` (sama seperti Remotive/RemoteOK).

4. **sync-remoteok-companies**
   - Cari jobs RemoteOK yang masih `company_id IS NULL`.
   - Buat row baru di `companies` kalau belum ada, atau reuse existing.
   - Link semua jobs ke company lewat `company_id`.

5. **sync-remotive-companies**
   - Cari jobs Remotive yang masih `company_id IS NULL`.
   - Buat row baru di `companies` kalau belum ada, atau reuse existing.
   - Link semua jobs ke company lewat `company_id`.

6. **sync-company-job-count**
   - Hitung jumlah open jobs per company.
   - Update `companies.open_positions_count`.

7. **enrich-jobs**
   - Pakai OpenAI (gpt-4o-mini) untuk generate:
     - `job_summary`
     - `job_perks`
   - Hanya jalan untuk jobs yang belum punya summary/perks atau masih terlalu pendek.

8. **enrich-companies**
   - Enrich company profile (description, industry, HQ, team_size, founded_year, dsb).
   - Juga pakai gpt-4o-mini, dibatasi batch size untuk kontrol biaya.

9. **enrich-company-domains**
   - Cari `domain` company via Logo.dev API.
   - Dipakai untuk fetch logo.

10. **sync-company-logos**
   - Sync logo dari jobs → companies, berdasarkan domain/logo yang tersedia.

**Error handling:**
- Tiap step dijalankan dengan `runStepSafe`.
- Kalau satu step gagal (misalnya RemoteOK timeout), pipeline tetap lanjut ke step berikutnya.
- HTTP response:
  - `200` kalau semua ok.
  - `207 Multi-Status` kalau ada step yang gagal.
- Body response:
  ```json
  {
    "ok": true,
    "results": [
      { "name": "scrape-remotive", "ok": true, "duration": 49828 },
      { "name": "scrape-remoteok", "ok": true, "duration": 24926 },
      ...
    ]
  }
  ```

## 🗓️ Weekly Pipeline (/api/cron/weekly)

**Schedule (UTC):**
- `0 9 * * 0` → 09:00 UTC setiap Minggu

**Steps:**

1. **enrich-company-domains**
   - Pastikan semua company baru punya domain yang benar.
   - Berguna kalau ada company baru yang belakangan muncul dari Remotive/RemoteOK.

2. **sync-company-logos**
   - Jalankan sync logo lagi sebagai maintenance mingguan.
   - Kalau semua logo sudah ada, script akan log "Updated 0 companies".

Weekly pipeline ini lebih ringan (tidak memanggil OpenAI untuk job/company summary) jadi aman untuk jalan walaupun daily juga sudah melakukan domain/logo enrichment.

**Error handling:**
- Sama seperti daily pipeline, menggunakan `runStepSafe` dengan prefix log `[cron-weekly]`.
- HTTP response:
  - `200` kalau semua ok.
  - `207 Multi-Status` kalau ada step yang gagal.

## 🔐 Authentication (CRON_SECRET)

Kedua endpoint (`/api/cron/daily` dan `/api/cron/weekly`) butuh token rahasia.

Token dibaca dari env: `CRON_SECRET`.

**Cara pemanggilan:**

Tambahkan query param: `?token=YOUR_SECRET_TOKEN`

Contoh:
- `/api/cron/daily?token=...`
- `/api/cron/weekly?token=...`

**Alternatif:** Authorization header:
```
Authorization: Bearer YOUR_SECRET_TOKEN
```

Jika token salah → response:
- Status: `401`
- Body: `"Unauthorized"`

## 🧪 Testing dengan curl

### Local development

Pastikan di `.env.local` sudah ada:
```
CRON_SECRET=your-local-cron-secret
```

Lalu jalanin dev server:
```bash
npm run dev
```

**Test daily:**
```bash
curl "http://localhost:3000/api/cron/daily?token=your-local-cron-secret"
```

**Test weekly:**
```bash
curl "http://localhost:3000/api/cron/weekly?token=your-local-cron-secret"
```

Kalau sukses, response kira-kira:
```json
{
  "ok": true,
  "results": [
    { "name": "enrich-company-domains", "ok": true, "duration": 250 },
    { "name": "sync-company-logos", "ok": true, "duration": 700 }
  ]
}
```

### Production (Vercel)

Gunakan domain production, misalnya:
- `https://www.workanywhere.pro`

Dan `CRON_SECRET` yang sama seperti yang diset di Vercel Project Settings → Environment Variables.

**Test daily:**
```bash
curl "https://www.workanywhere.pro/api/cron/daily?token=YOUR_PROD_CRON_SECRET"
```

**Test weekly:**
```bash
curl "https://www.workanywhere.pro/api/cron/weekly?token=YOUR_PROD_CRON_SECRET"
```

**Dengan Authorization header:**
```bash
curl -H "Authorization: Bearer YOUR_PROD_CRON_SECRET" \
  https://www.workanywhere.pro/api/cron/weekly
```

## 🗂️ Vercel Cron Config

Konfigurasi cron disimpan di `vercel.json`:

```json
{
  "crons": [
    {
      "path": "/api/cron/daily",
      "schedule": "0 6 * * *"
    },
    {
      "path": "/api/cron/weekly",
      "schedule": "0 9 * * 0"
    }
  ]
}
```

Semua waktu menggunakan timezone UTC.

Untuk mengubah jadwal, cukup edit `schedule` lalu deploy ulang.

**Catatan:** Vercel akan otomatis memanggil endpoint dengan query parameter `?token=...` jika `CRON_SECRET` sudah diset di environment variables. Untuk testing manual, tetap perlu menambahkan token secara eksplisit.

## 📋 Environment Variables

Required environment variables (set di Vercel):

- `CRON_SECRET` - Secret token untuk authentication
- `NEXT_PUBLIC_SUPABASE_URL` - Supabase project URL
- `SUPABASE_SERVICE_ROLE_KEY` - Supabase service role key
- `OPENAI_API_KEY` - OpenAI API key (untuk enrichment scripts di daily pipeline)
- `LOGODEV_SECRET_KEY` - Logo.dev API key (untuk domain enrichment)

## 🔍 Logging

### Daily Pipeline
Logs menggunakan prefix `[cron]`:
```
[cron] ▶ scrape-remotive START
[cron] ✅ scrape-remotive DONE in 49828ms
[cron] ▶ scrape-remoteok START
[cron] ✅ scrape-remoteok DONE in 24926ms
...
```

### Weekly Pipeline
Logs menggunakan prefix `[cron-weekly]`:
```
[cron-weekly] ▶ enrich-company-domains START
[cron-weekly] ✅ enrich-company-domains DONE in 250ms
[cron-weekly] ▶ sync-company-logos START
[cron-weekly] ✅ sync-company-logos DONE in 700ms
```

Prefix berbeda memudahkan filtering logs di Vercel dashboard atau monitoring tools.

## 🛠️ Individual Scripts

Semua scripts bisa dijalankan secara individual via npm:

```bash
npm run scrape:remotive
npm run scrape:remoteok
npm run sync:himalayas
npm run sync:remoteok-companies
npm run sync:remotive-companies
npm run sync:company-job-count
npm run enrich:jobs
npm run enrich:companies
npm run enrich:company-domains
npm run sync:company-logos
```

Scripts ini menggunakan fungsi export yang sama (`runXxx()`) yang dipanggil oleh cron endpoint, memastikan konsistensi behavior.

**Individual Script Details:**

- `scripts/scrape-remotive.ts` – Scrape Remotive API jobs
- `scripts/scrape-remoteok.ts` – Scrape RemoteOK API jobs
- `scripts/sync-himalayas.ts` – Sync Himalayas RSS jobs
- `scripts/sync-remoteok-companies-from-jobs.ts` – Sync RemoteOK companies from jobs
- `scripts/sync-remotive-companies-from-jobs.ts` – Sync Remotive companies from jobs
- `scripts/sync-company-job-count.ts` – Sync company job counts
- `scripts/enrich-jobs.ts` – Enrich jobs with AI summaries
- `scripts/enrich-companies.ts` – Enrich companies with AI profiles
- `scripts/enrich-company-domains.ts` – Enrich company domains via Logo.dev
- `scripts/sync-company-logos-from-jobs.ts` – Sync company logos from jobs

