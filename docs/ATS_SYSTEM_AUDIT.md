# 🔍 Audit Sistem ATS (Ashby & Greenhouse) - WorkAnywhere.pro

**Tanggal Audit:** 2025-01-XX  
**Status:** ✅ Read-only audit (tidak ada perubahan kode)

---

## 📋 Daftar Isi

1. [File & Modul Terkait ATS](#1-file--modul-terkait-ats)
2. [Schema & Relasi Data](#2-schema--relasi-data)
3. [Flow End-to-End Sync Ashby](#3-flow-end-to-end-sync-ashby)
4. [Flow Greenhouse](#4-flow-greenhouse)
5. [Validator / Health Check ATS](#5-validator--health-check-ats)
6. [Cron, Worker, & Runtime Setup](#6-cron-worker--runtime-setup)
7. [Analisis: Dampak Penambahan 1,000 ATS Companies](#7-analisis-dampak-penambahan-1000-ats-companies)
8. [Catatan & Risiko yang Perlu Diwaspadai](#8-catatan--risiko-yang-perlu-diwaspadai)

---

## 1. File & Modul Terkait ATS

### 1.1 Scripts Sync ATS

#### `scripts/sync-ashby.ts`
- **Fungsi Utama:** `runSyncAshby()`
- **Peran:** Sync jobs dari Ashby ATS menggunakan official API endpoint
- **Entry Point:** CLI script (`npm run sync:ashby`)
- **Sumber Data:** Query dari tabel `companies` dengan filter `ats_provider = 'ashby'` dan `ats_key IS NOT NULL`
- **API Endpoint:** `https://api.ashbyhq.com/posting-api/job-board/{ats_key}?includeCompensation=true`
- **Logging:** Menggunakan `logCronToDiscord()` untuk tracking

#### `scripts/sync-greenhouse.ts`
- **Fungsi Utama:** `runSyncGreenhouse()`
- **Peran:** Sync jobs dari Greenhouse ATS menggunakan official Job Board API
- **Entry Point:** CLI script (`npm run sync:greenhouse`)
- **Sumber Data:** Query dari tabel `companies` dengan filter `ats_provider = 'greenhouse'` dan `ats_key IS NOT NULL`
- **API Endpoint:** `https://api.greenhouse.io/v1/boards/{ats_key}/jobs?content=true`
- **Logging:** Console logging (tidak ada Discord logging)

#### `scripts/sync-ats.ts` ⭐ **UNIFIED ATS SYNC**
- **Fungsi Utama:** `runSyncAts()`
- **Peran:** Unified sync untuk multiple ATS types (Greenhouse, Lever, Workable, Jobicy)
- **Entry Point:** 
  - CLI script (`npm run sync:ats`)
  - Vercel Cron API route (`/api/cron/sync-ats`)
- **Sumber Data:** Query dari tabel `ats_companies` dengan filter `is_active = true`
- **Supported ATS Types:** `greenhouse`, `lever`, `workable`, `jobicy`
- **Fungsi Pendukung:**
  - `fetchGreenhouseJobs(base_url)` - Fetch dari Greenhouse API
  - `fetchLeverJobs(base_url)` - Parse RSS feed dari Lever
  - `fetchWorkableJobs(base_url)` - Parse RSS feed dari Workable
  - `fetchJobicyJobs(base_url)` - Fetch dari Jobicy JSON API
  - `ensureSupabaseCompanyForAtsCompany()` - Auto-create/link company di `companies` table
  - `markAggregatorDuplicatesForAtsJobs()` - Mark duplicate aggregator jobs
- **Rate Limiting:** 
  - 200ms delay antar job
  - 500ms delay antar company
- **Limits:**
  - `MAX_JOBS_PER_COMPANY` = 200 (env: `ATS_MAX_JOBS_PER_COMPANY`)
  - `MAX_TOTAL_JOBS_PER_RUN` = 200 (env: `ATS_MAX_TOTAL_JOBS_PER_RUN`)
- **Logging:** Menggunakan `sendCronDiscordLog()` dengan stats lengkap

#### `scripts/test-ashby-keys.ts`
- **Fungsi Utama:** Test script untuk validasi Ashby API keys
- **Peran:** Helper untuk menemukan valid `ats_key` untuk berbagai company
- **Method:** Brute-force test berbagai kombinasi slug dari company name

### 1.2 API Routes (Vercel Cron)

#### `app/api/cron/sync-ats/route.ts`
- **Method:** `GET`
- **Auth:** Protected dengan `isAuthorized()` (secret token)
- **Runtime:** `nodejs`
- **Peran:** Wrapper untuk `runSyncAts()` dari `scripts/sync-ats.ts`
- **Logging:** 
  - `logCronToDiscord()` untuk START/DONE/ERROR
  - `sendCronSummaryToDiscord()` untuk summary
- **Response:** JSON dengan `ok`, `results`, `durationMs`

### 1.3 Library Functions

#### `lib/upsertJobsToSupabase.ts`
- **Fungsi Utama:** `upsertJobsToSupabase(jobs, supabase)`
- **Peran:** Generic upsert function untuk jobs dengan deduplication logic
- **Deduplication Strategy:**
  1. Cek existing job by `(source, source_job_id)` jika `source_job_id` tersedia
  2. Fallback: cek by `checksum` (hash dari title + company + apply_url)
  3. Update jika found, Insert jika tidak
- **Return:** `{ inserted, updated, skipped }`

#### `lib/atsDashboard.ts`
- **Fungsi Utama:** `getAtsDashboardRows()`
- **Peran:** Fetch data untuk admin dashboard (`/admin/ats-sync`)
- **Query:** Join `companies` dengan `jobs` untuk statistik per ATS provider
- **Strict Mode:** Hanya count jobs dimana `jobs.source === companies.ats_provider`

### 1.4 Database Migrations

#### `supabase-ats-companies-migration.sql`
- **Peran:** Create table `ats_companies`
- **Schema:** Lihat section 2.1

#### `supabase-jobs-ats-migration.sql`
- **Peran:** Add ATS-specific columns ke `jobs` table
- **Columns Added:**
  - `source_job_id` (text) - Unique job ID dari ATS
  - `source_posted_at` (timestamptz) - Original posted date dari ATS
  - `is_ats` (boolean) - Flag untuk menandai job dari ATS layer
- **Indexes:**
  - `idx_jobs_source_job_id` - Partial index untuk `source_job_id IS NOT NULL`
  - `jobs_source_source_job_id_key` - Unique index pada `(source, source_job_id)`
  - `idx_jobs_is_ats` - Index untuk filtering `is_ats`

#### `supabase-companies-ats-migration.sql`
- **Peran:** Add ATS columns ke `companies` table
- **Columns Added:**
  - `ats_provider` (text) - Provider name (ashby, greenhouse, lever, workable, recruitee)
  - `ats_key` (text) - Custom identifier (subdomain, slug, job_board_name)
- **Indexes:**
  - `idx_companies_ats_provider` - Partial index untuk `ats_provider IS NOT NULL`
  - `idx_companies_ats_provider_key` - Composite index untuk efficient sync queries

---

## 2. Schema & Relasi Data

### 2.1 Tabel `ats_companies`

**Schema:**
```sql
CREATE TABLE public.ats_companies (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  company_name text NOT NULL,
  slug text UNIQUE NOT NULL,
  ats_type text NOT NULL CHECK (ats_type IN ('greenhouse', 'lever', 'workable', 'jobicy')),
  base_url text NOT NULL,
  supabase_company_id uuid REFERENCES public.companies(id) ON DELETE SET NULL,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);
```

**Field Usage:**

| Field | Usage | Contoh |
|-------|-------|--------|
| `company_name` | ✅ Aktif | "Supabase", "Stripe" |
| `slug` | ✅ Aktif | Unique identifier untuk company (bukan ATS subdomain) |
| `ats_type` | ✅ Aktif | Filter untuk switch case di `sync-ats.ts` |
| `base_url` | ✅ Aktif | Full URL ke ATS endpoint (career page atau API) |
| `is_active` | ✅ Aktif | Filter utama untuk sync (`WHERE is_active = true`) |
| `supabase_company_id` | ✅ Aktif | Foreign key ke `companies.id` (auto-linked oleh `ensureSupabaseCompanyForAtsCompany()`) |

**Indexes:**
- `idx_ats_companies_slug` - Unique lookup
- `idx_ats_companies_ats_type` - Filter by type
- `idx_ats_companies_is_active` - Filter active companies
- `idx_ats_companies_supabase_company_id` - Join dengan `companies`

**Catatan Penting:**
- `slug` di `ats_companies` adalah **company slug**, bukan ATS subdomain/key
- `base_url` adalah **full URL** ke ATS endpoint, bukan hanya domain
  - Contoh Greenhouse: `https://api.greenhouse.io/v1/boards/supabase`
  - Contoh Lever: `https://jobs.lever.co/company/rss`
  - Contoh Workable: `https://company.workable.com/jobs/feed`

### 2.2 Tabel `companies`

**ATS-Related Columns:**
- `ats_provider` (text) - Provider name: `ashby`, `greenhouse`, `lever`, `workable`, `recruitee`
- `ats_key` (text) - ATS-specific identifier:
  - **Ashby:** Job board key (e.g., `mercor`, `strada`)
  - **Greenhouse:** Board token (e.g., `supabase`, `stripe`)
  - **Lever:** Company slug
  - **Workable:** Company slug

**Relasi dengan `ats_companies`:**
- **TIDAK ADA relasi eksplisit** via foreign key
- Relasi dilakukan via:
  1. `ats_companies.supabase_company_id` → `companies.id` (one-way FK)
  2. Auto-matching by `company_name` (case-insensitive) di `ensureSupabaseCompanyForAtsCompany()`

**Usage Pattern:**
- **Legacy Pattern (sync-ashby.ts, sync-greenhouse.ts):** Query langsung dari `companies` dengan filter `ats_provider` dan `ats_key`
- **New Pattern (sync-ats.ts):** Query dari `ats_companies`, lalu auto-link/create di `companies`

### 2.3 Tabel `jobs`

**ATS-Related Columns:**

| Column | Type | Usage |
|--------|------|-------|
| `source` | text | ATS provider name: `ashby`, `greenhouse`, `lever`, `workable`, `jobicy` |
| `source_job_id` | text | Unique job ID dari ATS (untuk deduplication) |
| `source_posted_at` | timestamptz | Original posted date dari ATS |
| `is_ats` | boolean | Flag: `true` untuk jobs dari ATS, `false` untuk aggregator |
| `is_duplicate_of_ats` | boolean | Flag: `true` jika aggregator job duplicate dengan ATS job |
| `company_id` | uuid | FK ke `companies.id` |
| `checksum` | text | Hash untuk deduplication (title + company + apply_url) |

**Deduplication Strategy:**

1. **Primary:** `(source, source_job_id)` - Unique index untuk exact match
2. **Fallback:** `checksum` - Hash-based matching jika `source_job_id` tidak tersedia

**Relasi dengan ATS:**
- `jobs.source` = ATS provider name
- `jobs.company_id` → `companies.id` → (potentially) `ats_companies.supabase_company_id`

---

## 3. Flow End-to-End Sync Ashby

### 3.1 Entry Point

**Dua entry point berbeda:**

#### A. Legacy Script (`scripts/sync-ashby.ts`)
- **CLI:** `npm run sync:ashby`
- **Fungsi:** `runSyncAshby()`
- **Status:** ✅ Aktif, tapi mungkin deprecated untuk unified approach

#### B. Unified Script (`scripts/sync-ats.ts`)
- **CLI:** `npm run sync:ats`
- **API:** `GET /api/cron/sync-ats?secret=...`
- **Fungsi:** `runSyncAts()`
- **Status:** ⚠️ **TIDAK SUPPORT ASHBY** - Hanya support `greenhouse`, `lever`, `workable`, `jobicy`

**⚠️ CATATAN PENTING:** 
- `sync-ats.ts` **TIDAK** memiliki case untuk `ashby` di switch statement (line 775-792)
- Ashby hanya bisa di-sync via `sync-ashby.ts` yang terpisah
- Ini adalah **inconsistency** yang perlu diperhatikan!

### 3.2 Flow `sync-ashby.ts` (Legacy)

```
1. runSyncAshby() dipanggil
   ↓
2. Validate env vars (NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)
   ↓
3. Initialize Supabase admin client
   ↓
4. Query companies:
   SELECT id, name, ats_key 
   FROM companies 
   WHERE ats_provider = 'ashby' 
     AND ats_key IS NOT NULL
   ↓
5. Loop setiap company:
   a. Build API URL: 
      https://api.ashbyhq.com/posting-api/job-board/{ats_key}?includeCompensation=true
   b. Fetch jobs dari Ashby API (JSON response)
   c. Handle errors:
      - 404 → skip company
      - API error → skip company
      - Invalid format → skip company
   d. Normalize jobs:
      - Decode HTML entities
      - Sanitize HTML
      - Extract description text
      - Map fields: title, company_name, company_id, location, remote_policy, 
                    description_html, description_text, source='ashby', 
                    source_url, apply_url, posted_at, source_job_id
   e. Upsert via upsertJobsToSupabase():
      - Check existing by (source, source_job_id)
      - Fallback: check by checksum
      - Update atau Insert
   ↓
6. Aggregate stats (inserted, updated, skipped)
   ↓
7. Log ke Discord via logCronToDiscord()
```

### 3.3 Fetch Jobs dari Ashby

**API Endpoint:**
```
GET https://api.ashbyhq.com/posting-api/job-board/{ats_key}?includeCompensation=true
Headers: { Accept: "application/json" }
```

**Response Format:**
```typescript
interface AshbyResponse {
  jobs?: AshbyJob[];
  error?: string;
}

interface AshbyJob {
  id: string;                    // → source_job_id
  title: string;                  // → title
  descriptionHtml?: string;       // → description_html (after sanitization)
  descriptionPlain?: string;      // → description_text (fallback)
  location?: { name: string };    // → location, remote_policy
  jobUrl: string;                 // → apply_url
  publishedAt: string;            // → posted_at
}
```

**Pagination:** ❌ Tidak ada pagination - API return semua jobs dalam 1 response

**Rate Limiting:** ❌ Tidak ada explicit rate limiting di code

**Concurrency:** ❌ Sequential processing (for loop, tidak parallel)

### 3.4 Normalisasi & Mapping

**Normalization Steps:**

1. **HTML Processing:**
   ```typescript
   rawContent = job.descriptionHtml || job.descriptionPlain || ""
   decodedContent = decodeHtmlEntities(rawContent)
   sanitizedHtml = sanitizeJobHtml(decodedContent)
   descriptionText = cleanDescription(stripHtml(sanitizedHtml))
   ```

2. **Field Mapping:**
   ```typescript
   {
     title: j.title,
     company_name: company.name,           // Dari companies table
     company_id: company.id,               // Dari companies table
     location: j.location?.name || "Remote",
     remote_policy: j.location?.name?.toLowerCase().includes("remote") ? "remote" : null,
     description_html: sanitizedHtml,
     description_text: descriptionText,
     source: "ashby",
     source_url: url,                       // API endpoint URL
     apply_url: j.jobUrl,                   // Direct job URL
     posted_at: j.publishedAt ? new Date(j.publishedAt) : null,
     source_job_id: j.id                    // Ashby job ID
   }
   ```

3. **Company Linking:**
   - Menggunakan `company_id` langsung dari query `companies`
   - Tidak ada auto-create company (berbeda dengan `sync-ats.ts`)

### 3.5 Dedup & Update Logic

**Deduplication Strategy:**

```typescript
// Step 1: Check by (source, source_job_id)
if (job.source_job_id) {
  existing = await supabase
    .from("jobs")
    .select("id")
    .eq("source", "ashby")
    .eq("source_job_id", job.source_job_id)
    .maybeSingle();
}

// Step 2: Fallback - check by checksum
if (!existing) {
  checksum = makeJobChecksum({
    title: job.title,
    company: job.company_name,
    applyUrl: job.apply_url
  });
  
  existing = await supabase
    .from("jobs")
    .select("id")
    .eq("checksum", checksum)
    .maybeSingle();
}

// Step 3: Update or Insert
if (existing) {
  await supabase.from("jobs").update({ ...jobPayload }).eq("id", existing.id);
} else {
  await supabase.from("jobs").insert({ ...jobPayload });
}
```

**Soft Delete:** ❌ Tidak ada mekanisme soft-delete atau marking job sebagai `closed`

**Job Expiration:** ❌ Tidak ada handling untuk expired jobs

### 3.6 Logging & Observability

**Logging Points:**

1. **Start:** `logCronToDiscord({ route: "scripts/sync-ashby", status: "START" })`
2. **Per Company:** Console log dengan format `[ATS:Ashby] {company_name}: inserted=X, updated=Y, skipped=Z`
3. **Errors:** `logCronToDiscord({ status: "ERROR", errorMessage })` per company error
4. **Summary:** `logCronToDiscord({ status: "DONE", meta: { inserted, updated, skipped, durationMs } })`

**Metrics Tracked:**
- `totalInserted` - Total jobs inserted
- `totalUpdated` - Total jobs updated
- `totalSkipped` - Total jobs skipped (errors + duplicates)
- `durationMs` - Total execution time

**Discord Integration:** ✅ Menggunakan `logCronToDiscord()` dari `lib/discord-logger`

---

## 4. Flow Greenhouse

### 4.1 Entry Point

**Dua entry point:**

#### A. Legacy Script (`scripts/sync-greenhouse.ts`)
- **CLI:** `npm run sync:greenhouse`
- **Fungsi:** `runSyncGreenhouse()`
- **Status:** ✅ Aktif

#### B. Unified Script (`scripts/sync-ats.ts`)
- **CLI:** `npm run sync:ats`
- **API:** `GET /api/cron/sync-ats?secret=...`
- **Fungsi:** `runSyncAts()` → `fetchGreenhouseJobs()`
- **Status:** ✅ Aktif, menggunakan `ats_companies` table

### 4.2 Flow `sync-greenhouse.ts` (Legacy)

**Sangat mirip dengan `sync-ashby.ts`:**

```
1. runSyncGreenhouse() dipanggil
   ↓
2. Query companies:
   SELECT id, name, slug, ats_key 
   FROM companies 
   WHERE ats_provider = 'greenhouse' 
     AND ats_key IS NOT NULL
   ↓
3. Loop setiap company:
   a. Build API URL: 
      https://api.greenhouse.io/v1/boards/{ats_key}/jobs?content=true
   b. Fetch jobs dari Greenhouse API
   c. Normalize & upsert (sama seperti Ashby)
   ↓
4. Summary logging
```

**Perbedaan dengan Ashby:**
- API endpoint berbeda
- Response format sedikit berbeda (Greenhouse punya `content` field)
- Tidak ada Discord logging (hanya console)

### 4.3 Flow `sync-ats.ts` (Unified) - Greenhouse

**Lebih sophisticated:**

```
1. runSyncAts() dipanggil
   ↓
2. Query ats_companies:
   SELECT * FROM ats_companies 
   WHERE is_active = true 
   ORDER BY company_name
   ↓
3. Loop setiap atsCompany:
   a. Switch by ats_type:
      case "greenhouse":
        normalizedJobs = await fetchGreenhouseJobs(atsCompany.base_url)
   ↓
4. fetchGreenhouseJobs():
   a. Build URL: {base_url}/jobs?content=true
      (base_url sudah full URL dari ats_companies)
   b. Fetch dengan axios (timeout 30s)
   c. Normalize jobs:
      - Extract location dari job.location?.name
      - Detect remote_policy dari location string
      - Process HTML content (decode, sanitize)
      - Map semua fields
   ↓
5. Set company_name dari atsCompany.company_name
   ↓
6. Apply limits:
   - MAX_JOBS_PER_COMPANY (200)
   - MAX_TOTAL_JOBS_PER_RUN (200)
   ↓
7. ensureSupabaseCompanyForAtsCompany():
   a. Check supabase_company_id (jika sudah set)
   b. Try match by company_name (case-insensitive)
   c. Create new company jika tidak ditemukan
   d. Update ats_companies.supabase_company_id
   ↓
8. Upsert jobs (sama seperti Ashby)
   ↓
9. Rate limiting: sleep(500ms) antar company
```

**Perbedaan dengan Legacy:**
- ✅ Menggunakan `ats_companies` table (lebih flexible)
- ✅ Auto-create/link company
- ✅ Global limits (MAX_TOTAL_JOBS_PER_RUN)
- ✅ Better error handling
- ✅ Discord logging dengan stats lengkap

### 4.4 Fetch Jobs dari Greenhouse

**API Endpoint:**
```
GET https://api.greenhouse.io/v1/boards/{ats_key}/jobs?content=true
Headers: { 
  Accept: "application/json",
  User-Agent: "Mozilla/5.0 (compatible; WorkAnywhere/1.0)"
}
```

**Response Format:**
```typescript
interface GreenhouseResponse {
  jobs: GreenhouseJob[];
}

interface GreenhouseJob {
  id: number;                      // → source_job_id
  title: string;                   // → title
  absolute_url: string;            // → apply_url
  location?: { name: string };     // → location, remote_policy
  content?: string;                // → description_html (HTML content)
  updated_at?: string;             // → posted_at
  created_at?: string;             // → posted_at (fallback)
  departments?: Array<{ name: string }>;
}
```

**Pagination:** ❌ Tidak ada pagination

**Rate Limiting:** 
- ✅ 200ms delay antar job
- ✅ 500ms delay antar company
- ✅ Timeout 30s per request

**Concurrency:** ❌ Sequential

---

## 5. Validator / Health Check ATS

### 5.1 Test Script: `scripts/test-ashby-keys.ts`

**Fungsi:**
- Test berbagai kombinasi `ats_key` untuk menemukan valid Ashby API key
- Brute-force approach dengan slug variations

**Input:**
- Array of company names (hard-coded)
- Generate keys dari company name:
  ```typescript
  slug = slugify(name, { lower: true })
  variations = [
    slug,                           // "mercor"
    slug.replace(/[^a-z0-9]/g, ""), // "mercor" (no special chars)
    slug.split("-")[0],             // "mercor" (first part)
    slug.split("-").slice(0, 2).join("") // "mercor" (first 2 parts)
  ]
  ```

**Output:**
- Console log: `✅ {company} → KEY: {key} ({jobs} jobs)` jika valid
- Console log: `❌ {company} → No valid Ashby key` jika tidak ditemukan

**Validation Logic:**
```typescript
async function testKey(company: string, key: string) {
  const url = `https://api.ashbyhq.com/posting-api/job-board/${key}?includeCompensation=true`;
  try {
    const res = await axios.get(url, { timeout: 6000 });
    if (res.status === 200 && res.data?.jobs) {
      return { ok: true, jobs: res.data.jobs.length, key, url };
    }
  } catch (e: any) {
    if (e.response?.status === 404) return null;
  }
  return null;
}
```

**Usage:** Manual testing, tidak terintegrasi dengan sync pipeline

### 5.2 Health Check di Sync Process

**Built-in Validation:**

1. **API Response Validation:**
   - Check `res.ok` (HTTP status)
   - Check `json.error` (API error field)
   - Check `json.jobs` is array
   - Skip company jika invalid

2. **Job Validation:**
   - Check required fields: `title`, `apply_url` (atau `jobUrl`)
   - Skip job jika missing

3. **Company Validation:**
   - Check `ats_key` is not null
   - Check `ats_provider` matches expected value

**Tidak Ada:**
- ❌ Explicit health check endpoint
- ❌ Scheduled validation cron
- ❌ Auto-update `is_active` berdasarkan validation result
- ❌ Ping/health check sebelum sync

**Rekomendasi:**
- Tambahkan health check script yang bisa:
  1. Test semua `ats_companies` entries
  2. Update `is_active = false` jika API invalid
  3. Log hasil ke Discord

---

## 6. Cron, Worker, & Runtime Setup

### 6.1 Vercel Cron Routes

**Route:** `app/api/cron/sync-ats/route.ts`

**Method:** `GET`

**Auth:** 
```typescript
if (!isAuthorized(request)) {
  return new Response("Unauthorized", { status: 401 });
}
```
- Secret token via query param: `?secret=...`

**Schedule:** 
- **TIDAK ADA di `vercel.json`** (file kosong: `{ "crons": [] }`)
- Kemungkinan diatur manual di Vercel Dashboard
- Berdasarkan `docs/WorkAnywhere_Cron_Docs.md`: Schedule `0 20 * * *` (20:00 UTC = 03:00 WIB)

**Runtime:** `nodejs` (explicitly set)

**Execution Flow:**
```
GET /api/cron/sync-ats?secret=...
  ↓
isAuthorized() check
  ↓
logCronToDiscord({ status: "START" })
  ↓
runSyncPipeline() → runSyncAts()
  ↓
sendCronSummaryToDiscord()
  ↓
logCronToDiscord({ status: "DONE" })
  ↓
Return JSON: { ok, results, durationMs }
```

### 6.2 CLI Scripts (VPS Worker)

**Scripts yang bisa dijalankan di VPS:**

1. **`npm run sync:ats`** → `scripts/sync-ats.ts`
   - Unified sync untuk Greenhouse, Lever, Workable, Jobicy
   - **TIDAK include Ashby**

2. **`npm run sync:ashby`** → `scripts/sync-ashby.ts`
   - Dedicated Ashby sync
   - Query dari `companies` table

3. **`npm run sync:greenhouse`** → `scripts/sync-greenhouse.ts`
   - Legacy Greenhouse sync
   - Query dari `companies` table

**Perbedaan Vercel vs VPS:**

| Aspect | Vercel Cron | VPS Worker |
|--------|-------------|------------|
| **Entry Point** | API Route (`/api/cron/sync-ats`) | CLI Script (`npm run sync:ats`) |
| **Runtime Limit** | 300s (Vercel limit) | Unlimited |
| **Concurrency** | Single execution | Bisa parallel dengan queue |
| **Monitoring** | Vercel Function Logs + Discord | Console logs + Discord |
| **Error Handling** | Auto-retry oleh Vercel | Manual retry |

**Konfigurasi Limits:**

**Environment Variables:**
- `ATS_MAX_JOBS_PER_COMPANY` (default: `200`)
- `ATS_MAX_TOTAL_JOBS_PER_RUN` (default: `200`)

**Hard Limits di Code:**
```typescript
const MAX_JOBS_PER_COMPANY = Number(process.env.ATS_MAX_JOBS_PER_COMPANY ?? "200");
const MAX_TOTAL_JOBS_PER_RUN = Number(process.env.ATS_MAX_TOTAL_JOBS_PER_RUN ?? "200");
```

**Rate Limiting:**
- 200ms delay antar job
- 500ms delay antar company
- 30s timeout per API request

**Batch Processing:**
- ✅ Global limit: `MAX_TOTAL_JOBS_PER_RUN` (200 jobs total per run)
- ✅ Per-company limit: `MAX_JOBS_PER_COMPANY` (200 jobs per company)
- ✅ Early exit jika limit tercapai

---

## 7. Analisis: Dampak Penambahan 1,000 ATS Companies

### 7.1 Estimasi Waktu Eksekusi

**Current Setup:**
- Rate limiting: 200ms/job + 500ms/company
- Average jobs per company: ~50 jobs (asumsi)
- Current companies: ~10-20 companies (asumsi)

**Dengan 1,000 Companies:**

**Perhitungan:**
```
Total companies: 1,000
Jobs per company: 50 (average)
Total jobs: 50,000

Time per company:
  - API fetch: ~2s (average)
  - Process 50 jobs: 50 × 200ms = 10s
  - Company delay: 500ms
  - Total: ~12.5s per company

Total time: 1,000 × 12.5s = 12,500s = ~3.5 hours
```

**⚠️ PROBLEM:** 
- Vercel timeout: **300s (5 minutes)**
- Current limit: **MAX_TOTAL_JOBS_PER_RUN = 200**
- Dengan limit ini, hanya bisa process **~4 companies** per run (200 jobs ÷ 50 jobs/company)

**Dengan Limit Current:**
```
MAX_TOTAL_JOBS_PER_RUN = 200
Jobs per company = 50
Companies processed = 200 ÷ 50 = 4 companies per run

Time: 4 × 12.5s = 50s ✅ (masih dalam limit Vercel)
```

**Kesimpulan:**
- Dengan limit current, **tidak akan ada masalah waktu**
- Tapi hanya **4 companies** yang di-sync per run
- Butuh **250 runs** untuk sync semua 1,000 companies
- Jika run setiap jam: **~10.4 days** untuk complete sync

### 7.2 Beban ke Supabase

**Read Operations:**

Per run (200 jobs limit):
```
- Query ats_companies: 1 query (SELECT * WHERE is_active = true)
- Query companies (per company): 1-2 queries
  - Check existing company: 1 query
  - Create company (if needed): 1 insert
- Query jobs (per job): 2 queries
  - Check by (source, source_job_id): 1 query
  - Check by checksum (fallback): 1 query
- Total: ~400-500 queries per run
```

Dengan 1,000 companies:
- Jika semua active: Query `ats_companies` return 1,000 rows
- Memory usage: ~100KB (asumsi 100 bytes per row)
- ✅ Masih manageable

**Write Operations:**

Per run (200 jobs):
```
- Insert/Update jobs: 200 operations
- Update ats_companies (supabase_company_id): ~4 operations
- Insert companies (if new): ~0-4 operations
- Total: ~200-210 writes per run
```

**Impact:**
- ✅ Write load masih rendah (200 writes per run)
- ⚠️ Perlu monitor jika ada spike dari concurrent runs

**Indexes:**
- `idx_jobs_source_job_id` - Partial index, efficient untuk lookups
- `jobs_source_source_job_id_key` - Unique index, prevent duplicates
- `idx_jobs_is_ats` - Filter index
- ✅ Indexes sudah optimal untuk current query patterns

### 7.3 Beban ke VPS (jika digunakan)

**CPU:**
- HTML processing (decode, sanitize): ~10ms per job
- Hash calculation (checksum): ~1ms per job
- ✅ Low CPU usage

**RAM:**
- Per company: ~1MB (jobs array + normalized data)
- Peak: ~4MB (dengan limit 200 jobs)
- ✅ Very low memory footprint

**Network:**
- API calls: ~2s per company (timeout 30s)
- Rate limiting: 200ms/job + 500ms/company
- ✅ Network usage masih reasonable

### 7.4 Risiko Rate Limit dari ATS Providers

**Ashby:**
- ❌ Tidak ada documented rate limit
- ⚠️ Risk: Bisa di-block jika terlalu banyak requests
- **Recommendation:** Tambahkan exponential backoff

**Greenhouse:**
- ❌ Tidak ada documented rate limit
- ⚠️ Risk: Sama seperti Ashby
- **Recommendation:** Monitor response headers untuk rate limit info

**Current Protection:**
- ✅ 200ms delay antar job
- ✅ 500ms delay antar company
- ✅ Sequential processing (tidak parallel)
- ⚠️ Tidak ada retry logic dengan backoff

**Dengan 1,000 Companies:**
- Jika semua di-sync dalam 1 run: **1,000 API calls**
- Dengan rate limiting: **~12.5 hours** (tidak feasible)
- Dengan current limit: **4 API calls per run** ✅ Safe

### 7.5 Skalabilitas Arsitektur

**Current Architecture:**

**✅ Strengths:**
- ✅ Global limit (`MAX_TOTAL_JOBS_PER_RUN`) prevent overload
- ✅ Per-company limit prevent single company dari consume semua quota
- ✅ Early exit jika limit tercapai
- ✅ Sequential processing prevent rate limit issues
- ✅ Idempotent (safe to re-run)

**⚠️ Weaknesses:**
- ⚠️ Tidak ada batch processing untuk companies
- ⚠️ Tidak ada priority queue (semua companies treated equal)
- ⚠️ Tidak ada retry mechanism untuk failed companies
- ⚠️ Tidak ada monitoring untuk "stuck" companies

**Rekomendasi untuk Scale ke 1,000 Companies:**

1. **Batch Processing:**
   ```typescript
   // Process companies in batches
   const BATCH_SIZE = 50; // Process 50 companies per run
   const companies = await getActiveAtsCompanies();
   const batches = chunk(companies, BATCH_SIZE);
   const currentBatch = getCurrentBatchIndex(); // From DB or env
   const companiesToProcess = batches[currentBatch];
   ```

2. **Priority System:**
   ```sql
   -- Add priority column to ats_companies
   ALTER TABLE ats_companies ADD COLUMN priority INTEGER DEFAULT 0;
   -- Higher priority = sync first
   ```

3. **Retry Logic:**
   ```typescript
   // Track failed companies
   const failedCompanies = [];
   // Retry failed companies in next run
   ```

4. **Monitoring:**
   ```typescript
   // Track sync status per company
   UPDATE ats_companies 
   SET last_sync_at = NOW(), 
       last_sync_status = 'success' | 'failed',
       last_sync_error = NULL
   WHERE id = ?;
   ```

---

## 8. Catatan & Risiko yang Perlu Diwaspadai

### 8.1 Inconsistencies

**⚠️ CRITICAL: Ashby tidak ter-support di `sync-ats.ts`**

- `sync-ats.ts` hanya support: `greenhouse`, `lever`, `workable`, `jobicy`
- Ashby hanya bisa di-sync via `sync-ashby.ts` yang terpisah
- **Impact:** Jika mau inject 1,000 companies dari TheirStack yang pakai Ashby, perlu:
  1. Tambahkan case `ashby` di `sync-ats.ts`, ATAU
  2. Tetap pakai `sync-ashby.ts` terpisah (tidak unified)

**⚠️ Dual Pattern: Legacy vs New**

- **Legacy:** Query dari `companies` table (`ats_provider`, `ats_key`)
- **New:** Query dari `ats_companies` table
- **Impact:** Ada 2 cara berbeda untuk manage ATS companies:
  - Ashby/Greenhouse legacy: pakai `companies` table
  - Unified ATS: pakai `ats_companies` table
- **Recommendation:** Migrate semua ke `ats_companies` untuk consistency

### 8.2 Missing Features

**❌ Tidak Ada:**
1. **Job Expiration Handling:**
   - Tidak ada logic untuk mark job sebagai `closed` atau `expired`
   - Jobs yang sudah tidak ada di ATS tetap ada di database

2. **Soft Delete:**
   - Tidak ada mechanism untuk soft-delete jobs yang sudah tidak aktif

3. **Sync Status Tracking:**
   - Tidak ada `last_sync_at`, `last_sync_status` di `ats_companies`
   - Sulit untuk monitor health per company

4. **Retry Logic:**
   - Jika company gagal, tidak ada automatic retry
   - Perlu manual intervention

5. **Health Check Endpoint:**
   - Tidak ada endpoint untuk test semua ATS companies
   - Tidak ada auto-disable invalid companies

### 8.3 Data Quality Issues

**⚠️ Potential Issues:**

1. **Company Name Matching:**
   - `ensureSupabaseCompanyForAtsCompany()` pakai case-insensitive match
   - Risk: False positive matches (e.g., "Apple" vs "Apple Inc")
   - **Recommendation:** Tambahkan fuzzy matching atau manual review

2. **Duplicate Companies:**
   - Auto-create company bisa create duplicates jika name tidak exact match
   - **Recommendation:** Tambahkan deduplication logic

3. **Missing `source_job_id`:**
   - Beberapa ATS mungkin tidak provide unique job ID
   - Fallback ke `checksum` bisa kurang accurate
   - **Recommendation:** Monitor jobs tanpa `source_job_id`

### 8.4 Performance Considerations

**⚠️ Potential Bottlenecks:**

1. **Sequential Processing:**
   - Current: Sequential loop (1 company at a time)
   - Dengan 1,000 companies: Butuh banyak runs
   - **Recommendation:** Consider parallel processing dengan rate limiting

2. **Database Queries:**
   - Per job: 2 queries (check existing)
   - Dengan 200 jobs: 400 queries
   - **Recommendation:** Batch queries atau use `UPSERT` dengan conflict resolution

3. **Memory Usage:**
   - Current: Load all jobs ke memory sebelum process
   - Dengan large companies (100+ jobs): Bisa consume banyak memory
   - **Recommendation:** Stream processing atau pagination

### 8.5 Security & Error Handling

**✅ Good Practices:**
- ✅ Environment variable validation
- ✅ Error handling per company (continue on error)
- ✅ Discord logging untuk monitoring

**⚠️ Improvements Needed:**
- ⚠️ Tidak ada exponential backoff untuk rate limit
- ⚠️ Tidak ada circuit breaker untuk failed APIs
- ⚠️ Tidak ada alerting untuk consecutive failures

### 8.6 Recommendations untuk TheirStack Integration

**Jika mau inject 1,000 companies dari TheirStack:**

1. **Pilih Pattern:**
   - **Option A:** Tambahkan support `ashby` di `sync-ats.ts` (recommended)
   - **Option B:** Tetap pakai `sync-ashby.ts` terpisah

2. **Data Preparation:**
   ```sql
   -- Insert ke ats_companies (jika pakai unified)
   INSERT INTO ats_companies (company_name, slug, ats_type, base_url, is_active)
   VALUES 
     ('Company1', 'company1', 'ashby', 'https://api.ashbyhq.com/posting-api/job-board/key1', true),
     ('Company2', 'company2', 'greenhouse', 'https://api.greenhouse.io/v1/boards/key2', true),
     ...
   ```

3. **Batch Processing:**
   - Set `MAX_TOTAL_JOBS_PER_RUN` sesuai kebutuhan
   - Process companies in batches (50-100 per run)
   - Monitor progress via Discord logs

4. **Validation:**
   - Run `test-ashby-keys.ts` untuk validate keys sebelum insert
   - Test beberapa companies manual sebelum bulk insert

5. **Monitoring:**
   - Monitor Discord logs untuk errors
   - Track `inserted`, `updated`, `skipped` metrics
   - Alert jika error rate tinggi

---

## 📊 Summary

### Current State

**✅ Working:**
- Ashby sync via `sync-ashby.ts` (legacy pattern)
- Greenhouse sync via `sync-greenhouse.ts` (legacy) dan `sync-ats.ts` (unified)
- Unified sync untuk Greenhouse, Lever, Workable, Jobicy
- Deduplication logic dengan `(source, source_job_id)` dan `checksum`
- Rate limiting dan global limits
- Discord logging

**⚠️ Issues:**
- Ashby tidak ter-support di unified `sync-ats.ts`
- Dual pattern (legacy vs new)
- Tidak ada job expiration handling
- Tidak ada sync status tracking
- Tidak ada retry logic

**📈 Scalability:**
- Current limits: 200 jobs per run = ~4 companies per run
- Dengan 1,000 companies: Butuh ~250 runs untuk complete sync
- Architecture sudah cukup scalable dengan batch processing approach

### Next Steps untuk TheirStack Integration

1. **Decide Pattern:** Unified (`sync-ats.ts`) atau Legacy (`sync-ashby.ts`)
2. **Add Ashby Support:** Jika pilih unified, tambahkan case `ashby` di `sync-ats.ts`
3. **Prepare Data:** Insert 1,000 companies ke `ats_companies` atau `companies` table
4. **Test:** Validate beberapa companies sebelum bulk insert
5. **Monitor:** Track sync progress via Discord logs
6. **Iterate:** Adjust limits dan batch size berdasarkan results

---

**End of Audit Report**

