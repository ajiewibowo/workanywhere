# Implementasi Protection untuk Manual Logo

## 📋 Ringkasan Perubahan

Implementasi guard untuk melindungi **manual logo** (hasil upload via Supabase Storage) dari overwrite oleh fallback sources (favicon, remotive, generated SVG).

---

## ✅ File yang Diubah

### 1. **`lib/media/logo.ts`** (Core Helper Functions)
- ✅ Tambah helper functions:
  - `isSupabaseManualLogo()` - Detect Supabase Storage URL
  - `isFallbackLogo()` - Detect fallback logos (SVG, Google favicon, Remotive)
  - `isManualLogo()` - Detect manual logo (Supabase Storage atau non-fallback)
- ✅ Update `shouldUpdateLogo()` - Tambah guard manual logo di awal function

### 2. **`scripts/sync-company-logos-from-jobs.ts`**
- ✅ Tambah import `isManualLogo`
- ✅ Tambah guard sebelum update logo_url

### 3. **`scripts/refresh-company-logos-cli.ts`**
- ✅ Tambah import `isManualLogo`
- ✅ Tambah guard sebelum fetch dan update logo

### 4. **`lib/logos/generateAndPersistFallbackLogo.ts`**
- ✅ Tambah import `isManualLogo`
- ✅ Tambah parameter `existingLogoUrl` ke function signature
- ✅ Tambah guard sebelum generate dan persist fallback SVG

### 5. **`lib/logos/processCompanyLogoBatch.ts`**
- ✅ Tambah import `isManualLogo`
- ✅ Tambah guard sebelum update dengan Google favicon

### 6. **`scripts/retry-company-logos.ts`**
- ✅ Update pemanggilan `generateAndPersistFallbackLogo()` untuk pass `existingLogoUrl`

### 7. **`app/api/cron/retry-company-logos/route.ts`**
- ✅ Update pemanggilan `generateAndPersistFallbackLogo()` untuk pass `existingLogoUrl`

---

## 🔒 File yang Sudah Ter-Protect (Menggunakan `shouldUpdateLogo()`)

File-file berikut **sudah aman** karena menggunakan `shouldUpdateLogo()` yang sekarang sudah include guard manual logo:

- ✅ `scripts/enrich-companies.ts`
- ✅ `scripts/backfill-company-logos.ts`
- ✅ `scripts/retry-company-logos.ts` (sebagian, untuk logic yang pakai `shouldUpdateLogo()`)
- ✅ `app/api/cron/backfill-company-logos/route.ts`
- ✅ `app/api/cron/retry-company-logos/route.ts` (sebagian, untuk logic yang pakai `shouldUpdateLogo()`)

---

## 📝 Contoh Perubahan (Diff)

### Contoh 1: Update `shouldUpdateLogo()` di `lib/media/logo.ts`

```typescript
export function shouldUpdateLogo(currentLogoUrl: string | null | undefined, newLogoUrl: string | null): boolean {
  // No new logo to set
  if (!newLogoUrl) return false;

  // Current is empty - always update
  if (!currentLogoUrl || currentLogoUrl.trim() === '') return true;

  // CRITICAL: Never overwrite manual logos (Supabase Storage or any non-fallback URL)
  if (isManualLogo(currentLogoUrl)) {
    return false;
  }

  // ... rest of the logic (provider hierarchy, upgrade rules, etc.)
}
```

### Contoh 2: Guard di `lib/logos/generateAndPersistFallbackLogo.ts`

```typescript
export async function generateAndPersistFallbackLogo(opts: {
  supabase: SupabaseClient;
  companyId: string;
  companyName: string;
  existingLogoUrl?: string | null; // NEW parameter
}): Promise<GenerateFallbackLogoResult> {
  const { supabase, companyId, companyName, existingLogoUrl } = opts;

  try {
    // CRITICAL: Never overwrite manual logos
    if (existingLogoUrl && isManualLogo(existingLogoUrl)) {
      return {
        ok: false,
        error: 'skip(manual-logo): company has manual logo (protected)',
      };
    }

    // ... rest of the logic
  }
}
```

### Contoh 3: Guard di `scripts/refresh-company-logos-cli.ts`

```typescript
async function processCompany(
  company: Company,
  supabase: ReturnType<typeof createClient>
): Promise<ProcessResult> {
  // ... domain validation ...

  // CRITICAL: Never overwrite manual logos
  if (isManualLogo(company.logo_url)) {
    result.action = "failed";
    result.error = "skip(manual-logo): company has manual logo (protected)";
    return result;
  }

  // ... fetch logo and update ...
}
```

---

## 🎯 Hasil Implementasi

### Sebelum:
- ❌ Manual logo (Supabase Storage) bisa di-overwrite oleh:
  - Google favicon
  - Remotive logo
  - Generated SVG fallback
- ❌ Cron jobs dan scripts bisa mengubah logo yang sudah di-upload manual

### Sesudah:
- ✅ Manual logo (Supabase Storage) **TIDAK PERNAH** di-overwrite oleh fallback sources
- ✅ Semua cron jobs dan scripts akan **skip** update jika company sudah punya manual logo
- ✅ Fallback hanya mengisi:
  - `logo_url` yang NULL/empty, atau
  - `logo_url` yang sendiri masih fallback (SVG, Google favicon, Remotive)

---

## 🔍 Helper Functions yang Ditambahkan

### `isSupabaseManualLogo(url)`
Detect apakah URL adalah hasil upload manual ke Supabase Storage.

**Pattern**: URL mengandung `/storage/v1/object/public/company-logos/`

### `isFallbackLogo(url)`
Detect apakah URL adalah fallback logo yang boleh di-overwrite.

**Patterns**:
- `data:image/svg+xml` (generated SVG)
- `https://www.google.com/s2/favicons` (Google favicon)
- `remotive.com` + `logo` (Remotive logo)

### `isManualLogo(url)`
Detect apakah URL adalah manual logo yang **TIDAK BOLEH** di-overwrite.

**Returns `true` jika**:
- URL adalah Supabase Storage manual upload, atau
- URL bukan fallback logo (artinya manual/unknown source)

---

## 📊 Testing Checklist

Setelah implementasi ini, pastikan:

- [ ] Manual upload logo via `/api/admin/upload-company-logo` masih berfungsi
- [ ] Logo yang sudah di-upload manual tidak di-overwrite oleh:
  - [ ] `scripts/enrich-companies.ts`
  - [ ] `scripts/backfill-company-logos.ts`
  - [ ] `scripts/retry-company-logos.ts`
  - [ ] `scripts/sync-company-logos-from-jobs.ts`
  - [ ] `scripts/refresh-company-logos-cli.ts`
  - [ ] `app/api/cron/backfill-company-logos/route.ts`
  - [ ] `app/api/cron/retry-company-logos/route.ts`
- [ ] Fallback logo (NULL, SVG, Google favicon, Remotive) masih bisa di-update
- [ ] Upgrade dari fallback ke better source masih berfungsi (remotive > google > fallback)

---

## 🚀 Next Steps

1. **Testing**: Test semua cron jobs dan scripts dengan company yang punya manual logo
2. **Monitoring**: Monitor logs untuk melihat berapa banyak companies yang di-skip karena manual logo
3. **Documentation**: Update dokumentasi cron jobs jika perlu

---

## 📝 Catatan Penting

- **Manual Logo Pattern**: Supabase Storage URL mengandung `/storage/v1/object/public/company-logos/`
- **Fallback Logo Patterns**: 
  - Generated SVG: `data:image/svg+xml;base64,...`
  - Google Favicon: `https://www.google.com/s2/favicons?...`
  - Remotive: URL mengandung `remotive.com` dan `/job/` dan `/logo`
- **Protection Level**: 
  - Manual logo **TIDAK PERNAH** di-overwrite
  - Fallback logo bisa di-upgrade ke better source (remotive > google > fallback)
  - NULL/empty logo selalu bisa di-fill dengan fallback

