# STEP 1: Peta Lengkap Sistem Logo - WorkAnywhere.pro

## 📋 Daftar File yang Menyentuh Logo

### 🔧 BACKEND SCRIPTS / ENRICHMENT (Menulis/Mengupdate `logo_url`)

#### 1. `scripts/enrich-companies.ts`
- **Fungsi utama**: `runEnrichBatch()`, `runEnrichCompanies()`
- **Peran**: 
  - Enrich company data menggunakan AI (OpenAI/DeepSeek)
  - **MENULIS** `logo_url` via `getCompanyLogoUrl()` dan `shouldUpdateLogo()`
  - Update hanya jika `logo_url` kosong atau `shouldUpdateLogo()` return true
  - Baris 574-603: Logic untuk fetch dan update logo setelah enrichment
- **Catatan**: Menggunakan `shouldUpdateLogo()` untuk prevent downgrade, tapi belum ada guard untuk manual logo

#### 2. `scripts/backfill-company-logos.ts`
- **Fungsi utama**: `processCompanyLogo()`, `main()`
- **Peran**:
  - Backfill logo untuk companies dengan `logo_url` NULL atau empty
  - **MENULIS** `logo_url` via `getCompanyLogoUrl()` dan `shouldUpdateLogo()`
  - Baris 109-138: Process logo dan update database
- **Catatan**: Menggunakan `shouldUpdateLogo()` tapi belum cek manual logo

#### 3. `scripts/retry-company-logos.ts`
- **Fungsi utama**: `processCompanyLogoRecheck()`, `main()`
- **Peran**:
  - Retry logo untuk companies dengan status 'pending'/'failed'
  - **MENULIS** `logo_url`, `logo_source`, `logo_status` via Logo Pipeline V3
  - Baris 193-360: Logic lengkap untuk recheck logo dengan fallback SVG
- **Catatan**: Menggunakan `shouldUpdateLogo()` tapi belum cek manual logo

#### 4. `scripts/sync-company-logos-from-jobs.ts`
- **Fungsi utama**: `runSyncCompanyLogos()`
- **Peran**:
  - Sync logo dari `jobs.company_logo` → `companies.logo_url`
  - **MENULIS** `logo_url` langsung dari job logo (baris 224-227)
  - Skip jika company sudah punya logo_url
  - Skip remotive.com URLs
- **Catatan**: **PENTING** - Script ini bisa overwrite manual logo jika company.logo_url kosong!

#### 5. `scripts/refresh-company-logos-cli.ts`
- **Fungsi utama**: `processCompany()`, `main()`
- **Peran**:
  - Auto-fix logo untuk companies dengan logo_url NULL atau fallback logos
  - **MENULIS** `logo_url`, `logo_source`, `logo_status` via `fetchLogoForDomain()`
  - Baris 115-264: Process company dengan priority Google → DuckDuckGo → Generated SVG
- **Catatan**: Tidak ada guard untuk manual logo, bisa overwrite!

---

### 🌐 API ROUTES / CRON ENDPOINTS (Menulis/Mengupdate `logo_url`)

#### 6. `app/api/cron/backfill-company-logos/route.ts`
- **Fungsi utama**: `processCompanyLogo()`, `GET()`
- **Peran**:
  - Cron endpoint untuk backfill logo (mirip dengan script CLI)
  - **MENULIS** `logo_url` via `getCompanyLogoUrl()` dan `shouldUpdateLogo()`
  - Baris 102-159: Process dan update logo
- **Catatan**: Menggunakan `shouldUpdateLogo()` tapi belum cek manual logo

#### 7. `app/api/cron/retry-company-logos/route.ts`
- **Fungsi utama**: `processCompanyLogoRecheck()`, `GET()`
- **Peran**:
  - Cron endpoint untuk retry logo (mirip dengan script CLI)
  - **MENULIS** `logo_url`, `logo_source`, `logo_status` via Logo Pipeline V3
  - Baris 207-374: Logic lengkap untuk recheck logo
- **Catatan**: Menggunakan `shouldUpdateLogo()` tapi belum cek manual logo

#### 8. `app/api/cron/enrich-company-domains/route.ts`
- **Fungsi utama**: `GET()`
- **Peran**:
  - Enrich `companies.domain` dari job URLs
  - **TIDAK LANGSUNG** update `logo_url`, tapi bisa trigger logo fetch setelah domain di-update
  - Baris 140-165: Update domain dan set `logo_status` ke 'pending' jika sebelumnya 'no-domain'
- **Catatan**: Tidak langsung update logo, tapi bisa trigger proses lain

#### 9. `app/api/admin/upload-company-logo/route.ts`
- **Fungsi utama**: `POST()`
- **Peran**:
  - **MANUAL UPLOAD** logo via admin interface
  - Upload ke Supabase Storage (`company-logos` bucket)
  - **MENULIS** `logo_url` dengan Supabase Storage public URL (baris 135-142)
- **Catatan**: **INI ADALAH MANUAL LOGO** - URL akan mengandung `/storage/v1/object/public/company-logos/`

---

### 📚 UTILITY LIBRARIES (Helper Functions)

#### 10. `lib/media/logo.ts`
- **Fungsi utama**: 
  - `getCompanyLogoUrl()` - Fetch logo dengan priority Remotive → Google → Fallback SVG
  - `shouldUpdateLogo()` - Check apakah logo boleh di-update (prevent downgrade)
  - `getLogoSource()` - Detect source dari URL (remotive/google/fallback/none)
  - `inferLogoSourceFromUrl()` - Infer logo_source untuk database
- **Peran**:
  - Core logic untuk logo fetching dan update decision
  - Baris 218-295: `getCompanyLogoUrl()` - fetch logo dengan fallback
  - Baris 361-387: `shouldUpdateLogo()` - prevent downgrade tapi belum cek manual logo
- **Catatan**: **PENTING** - `shouldUpdateLogo()` belum cek manual logo (Supabase Storage)

#### 11. `lib/logos/fetchLogoForDomain.ts`
- **Fungsi utama**: `fetchLogoForDomain()`
- **Peran**:
  - Fetch logo dari external providers (Remotive, Google, DuckDuckGo)
  - Return `FetchLogoResult` dengan provider info
  - Baris 67-173: Logic untuk fetch dari berbagai provider
- **Catatan**: Tidak langsung write ke DB, hanya return URL

#### 12. `lib/logos/generateAndPersistFallbackLogo.ts`
- **Fungsi utama**: `generateAndPersistFallbackLogo()`
- **Peran**:
  - Generate fallback SVG dengan 2-letter initials
  - **MENULIS** `logo_url` dengan data URL (`data:image/svg+xml;base64,...`)
  - Baris 19-60: Generate dan persist fallback logo
- **Catatan**: **PENTING** - Function ini langsung write ke DB tanpa cek manual logo!

#### 13. `lib/logos/processCompanyLogoBatch.ts`
- **Fungsi utama**: `processCompanyLogoRecheck()`, `processCompanyLogoBatch()`
- **Peran**:
  - Batch processing untuk logo recheck
  - **MENULIS** `logo_url` dengan Google favicon (baris 99-109)
  - Filter companies yang perlu diperbaiki (baris 210-248)
- **Catatan**: **PENTING** - Tidak ada guard untuk manual logo, langsung overwrite dengan Google favicon!

#### 14. `lib/logos/fallbackSvg.ts`
- **Fungsi utama**: 
  - `buildFallbackSvg()` - Build SVG string
  - `buildFallbackDataUrl()` - Build data URL untuk database
- **Peran**:
  - Generate fallback SVG dengan initials
  - Baris 51-77: Build SVG dan data URL
- **Catatan**: Tidak langsung write ke DB, hanya generate URL

#### 15. `lib/logo-utils.ts`
- **Fungsi utama**: 
  - `sanitizeLogo()` - Filter Remotive URLs
  - `getJobLogoUrl()` - Get logo dengan priority untuk job display
- **Peran**:
  - Helper untuk sanitize dan get logo URL di frontend
  - Baris 6-15: Sanitize Remotive URLs
  - Baris 43-66: Get logo dengan priority (companies.logo_url > job.company_logo > Google favicon)
- **Catatan**: Tidak write ke DB, hanya untuk display

#### 16. `lib/company-utils.ts`
- **Fungsi utama**: `getCompanyLogoUrl()`
- **Peran**:
  - Simple getter untuk `logo_url` dari company object
  - Baris 8-19: Return logo_url jika available
- **Catatan**: Tidak write ke DB, hanya read

---

### 🎨 FRONTEND COMPONENTS (Membaca/Menampilkan Logo)

#### 17. `app/components/company-logo.tsx`
- **Fungsi utama**: `CompanyLogo` component
- **Peran**:
  - Render logo perusahaan di UI
  - **MEMBACA** `logo_url` dari props
  - Priority: logo_url → domain fallback (Google favicon) → monogram
  - Baris 14-119: Component logic dengan fallback handling
- **Catatan**: 
  - Filter Remotive URLs di frontend (baris 32-34)
  - Tidak write ke DB, hanya display
  - **PENTING**: `onError` handler tidak update state/server (baris 64, 79, 100)

#### 18. `app/jobs/[slug]/page.tsx`
- **Fungsi utama**: Job detail page
- **Peran**:
  - **MEMBACA** `logo_url` dari company object untuk display
  - Menggunakan `getJobLogoUrl()` untuk priority logo
  - Baris 318, 411, 489, 494, 508, 518, 531, 648, 889, 960: Read logo_url
- **Catatan**: Tidak write ke DB, hanya read dan display

#### 19. `app/components/companies-list.tsx`
- **Peran**: List companies dengan logo
- **Catatan**: Hanya read dan display

#### 20. `app/components/job-list.tsx`
- **Peran**: List jobs dengan company logo
- **Catatan**: Hanya read dan display

#### 21. `app/companies/[slug]/page.tsx`
- **Peran**: Company detail page dengan logo
- **Catatan**: Hanya read dan display

#### 22. `app/admin/companies/logo-manager/logo-manager-client.tsx`
- **Fungsi utama**: `LogoManagerClient` component
- **Peran**:
  - Admin UI untuk manual upload logo
  - Call `/api/admin/upload-company-logo` untuk upload
  - Baris 12-214: Client component untuk upload form
- **Catatan**: Tidak langsung write, hanya call API endpoint

---

### 🔄 BATCH PROCESSING / WORKER

#### 23. `lib/logos/processCompanyLogoBatch.ts` (sudah disebutkan di #13)
- Batch processing untuk logo fixes

---

### 📊 MIGRATION / SQL FILES (Reference Only)

#### 24. `supabase-companies-logo-url-migration.sql`
- Migration untuk menambah kolom `logo_url`

#### 25. `supabase-companies-logo-v2-migration.sql`
- Migration untuk menambah kolom `logo_source`, `logo_status`, `logo_checked_at`

#### 26. `supabase-jobs-company-logo-migration.sql`
- Migration untuk menambah kolom `company_logo` di jobs table

---

## 🚨 RINGKASAN KRITIS

### File yang **MENULIS/MENGUPDATE** `logo_url` (Perlu Guard Manual Logo):

1. ✅ **`app/api/admin/upload-company-logo/route.ts`** - Manual upload (SUDAH AMAN, ini yang kita mau protect)
2. ❌ **`scripts/enrich-companies.ts`** - Perlu guard
3. ❌ **`scripts/backfill-company-logos.ts`** - Perlu guard
4. ❌ **`scripts/retry-company-logos.ts`** - Perlu guard
5. ❌ **`scripts/sync-company-logos-from-jobs.ts`** - Perlu guard
6. ❌ **`scripts/refresh-company-logos-cli.ts`** - Perlu guard
7. ❌ **`app/api/cron/backfill-company-logos/route.ts`** - Perlu guard
8. ❌ **`app/api/cron/retry-company-logos/route.ts`** - Perlu guard
9. ❌ **`lib/logos/generateAndPersistFallbackLogo.ts`** - Perlu guard
10. ❌ **`lib/logos/processCompanyLogoBatch.ts`** - Perlu guard

### File yang **MEMBACA** `logo_url` (Tidak Perlu Guard, Tapi Perlu Pastikan Priority):

1. `app/components/company-logo.tsx` - Frontend component
2. `app/jobs/[slug]/page.tsx` - Job detail page
3. `lib/logo-utils.ts` - Helper untuk get logo
4. `lib/company-utils.ts` - Simple getter

### Helper Functions yang Perlu Diperbarui:

1. `lib/media/logo.ts`:
   - `shouldUpdateLogo()` - Perlu tambah cek manual logo
   - Perlu tambah `isFallbackLogo()` dan `isSupabaseManualLogo()`

---

## 📝 CATATAN PENTING

1. **Manual Logo Pattern**: 
   - Supabase Storage URL: mengandung `/storage/v1/object/public/company-logos/`
   - Upload via: `app/api/admin/upload-company-logo/route.ts`

2. **Fallback Logo Patterns**:
   - Generated SVG: `data:image/svg+xml;base64,...`
   - Google Favicon: `https://www.google.com/s2/favicons?...`
   - Remotive: URL mengandung `remotive.com` dan `/job/` dan `/logo`

3. **Current Protection**:
   - `shouldUpdateLogo()` sudah prevent downgrade (remotive > google > fallback)
   - Tapi belum ada protection untuk manual logo (Supabase Storage)

4. **Frontend Fallback**:
   - `CompanyLogo` component sudah handle fallback dengan baik
   - Tidak update database saat onError (sudah benar)

---

## ✅ NEXT STEPS

Setelah review ini, lanjut ke:
- **STEP 2**: Rancang strategi perubahan dengan helper functions
- **STEP 3**: Implementasi guard di semua file yang write logo_url
- **STEP 4**: Perbaikan di frontend (jika perlu)

