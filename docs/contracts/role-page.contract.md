---

# 🔒 ROLE PAGE CONTRACT v1.0 (LOCKED – WA.PRO)

> **Tujuan dokumen ini:**
> Menjamin **SEMUA role page WA.pro 100% konsisten** secara struktur & UX,
> **tidak berubah** meskipun:
>
> * nambah 10 / 100 / 1000 role
> * data kosong / parsial
> * source ATS beda-beda
> * AI enrichment gagal

Dokumen ini **mengikat UI, data-loader, dan AI**.
Pelanggaran kontrak ini = **BUG (bukan feature)**.

---

## 1️⃣ DEFINISI ROLE PAGE (NON-NEGOTIABLE)

A **Role Page** adalah halaman dengan path:

```
/remote-jobs/[role-slug]
```

Contoh valid:

* `/remote-jobs/web-developer`
* `/remote-jobs/backend-engineer`
* `/remote-jobs/frontend-developer`

Semua role page:

* **HARUS punya struktur identik**
* **TIDAK BOLEH conditional render di level page**

---

## 2️⃣ GLOBAL RULES (WAJIB DIPATUHI)

### ❌ FORBIDDEN (ABSOLUT)

```ts
if (!data) return null
if (data && renderBlock)
{data && <Component />}
```

❌ **Tidak boleh ada conditional render untuk block utama.**

---

### ✅ WAJIB

```ts
<Component data={data ?? DEFAULT_DATA} />
```

Aturan emas:

> **UI tidak pernah bertanya “ada data atau tidak”.
> UI hanya bertanya “apa yang harus dirender”.**

---

## 3️⃣ ROLE PAGE STRUCTURE (URUTAN FINAL)

> ⚠️ **URUTAN INI TIDAK BOLEH BERUBAH**
> (UX, SEO, crawl stability)

### 🧱 SECTION ORDER

1. **Hero Section**
2. **Job List Section**
3. **Quick Facts Section**
4. **Salary Overview Section**
5. **SEO Content Section**
6. **Market Insights Section**
7. **FAQ Section**
8. **Internal Links / Related Roles**

---

## 4️⃣ PER-SECTION CONTRACT (DETAIL)

---

### 1. HERO SECTION (WAJIB)

**Tujuan:** orientasi + intent confirmation

**Selalu render.**

**Minimal content:**

* Role title
* “Remote Jobs” context
* Optional short description (fallback allowed)

**Fallback rules:**

* Jika title kosong → gunakan canonical role label
* Tidak pernah kosong visual

---

### 2. JOB LIST SECTION (WAJIB)

**Tujuan:** monetizable core

**Selalu render.**

**Behavior:**

* Jika job > 0 → render job cards
* Jika job = 0 → render:

  * Empty state message (copy statis)
  * CTA (alert / newsletter / explore roles)

⚠️ **Tidak boleh hidden.**

---

### 3. QUICK FACTS SECTION (WAJIB)

**Tujuan:** scannability + SEO enhancement

**Selalu render.**

**Isi:**

* 4–6 fact slots (remote %, demand, skills, etc)

**Fallback rules:**

* Data kosong → tampilkan placeholder copy
* Layout TIDAK berubah

---

### 4. SALARY OVERVIEW SECTION (WAJIB)

**Tujuan:** high-intent SEO + user trust

**Selalu render.**

**Isi:**

* Salary range (min / max / avg)
* Currency & timeframe

**Fallback rules:**

* Jika data kosong:

  * tampilkan “Salary data varies by region”
  * NO hide

---

### 5. SEO CONTENT SECTION (WAJIB)

**Tujuan:** programmatic SEO body

**Selalu render.**

**Isi:**

* 2–5 paragraph text
* H2/H3 structure tetap

**Fallback rules:**

* Data kosong → render static generic content template

⚠️ **Ini tidak boleh hilang.**

---

### 6. MARKET INSIGHTS SECTION (WAJIB)

**Tujuan:** differentiation + authority

**Selalu render.**

**Isi:**

* Demand trend
* Hiring signals
* Tooling trends

**Fallback rules:**

* Empty state copy
* Skeleton allowed

---

### 7. FAQ SECTION (WAJIB)

**Tujuan:** SERP feature capture

**Selalu render.**

**Isi:**

* Min 3 Q&A
* Max 6 Q&A

**Fallback rules:**

* Jika AI gagal → render static FAQs

---

### 8. INTERNAL LINKS SECTION (WAJIB)

**Tujuan:** crawl flow + topical authority

**Selalu render.**

**Isi:**

* Related roles
* Category links

---

## 5️⃣ DATA LOADER CONTRACT (CRITICAL)

**Data loader TIDAK BOLEH return undefined untuk block utama.**

WAJIB:

```ts
return {
  hero: data.hero ?? DEFAULT_HERO,
  jobs: data.jobs ?? [],
  quickFacts: data.quickFacts ?? DEFAULT_QUICK_FACTS,
  salary: data.salary ?? DEFAULT_SALARY,
  seoContent: data.seoContent ?? DEFAULT_SEO_CONTENT,
  marketInsights: data.marketInsights ?? DEFAULT_MARKET_INSIGHTS,
  faq: data.faq ?? DEFAULT_FAQ,
  internalLinks: data.internalLinks ?? DEFAULT_LINKS,
}
```

---

## 6️⃣ SINGLE RENDER PATH RULE

> **HANYA BOLEH ADA SATU RENDER PATH**

❌ Legacy vs programmatic dual path = **BUG**

Semua role page:

* Lewat renderer yang sama
* Lewat schema yang sama

---

## 7️⃣ QA CHECKLIST (MANDATORY)

Sebelum role baru dianggap **VALID**:

* [ ] Semua 8 section muncul
* [ ] Tidak ada section hilang
* [ ] Empty state terlihat rapi
* [ ] Tidak ada conditional render di page
* [ ] Role lama & baru IDENTIK layout-nya

---

## 8️⃣ FINAL LAW (PALING PENTING)

> **ROLE PAGE TIDAK BOLEH BERUBAH BENTUK.
> DATA BOLEH JELEK, KOSONG, ATAU GAGAL.**

Kalau satu role page beda layout →
**SELURUH SYSTEM DINYATAKAN RUSAK.**

---

## 🧠 CATATAN UNTUK CURSOR / AI

> Jangan:
>
> * menambah logic conditional
> * menghilangkan section
> * “improve UX” tanpa izin

> Tugas AI:
>
> * mengisi data
> * memperbaiki fallback
> * BUKAN mengubah struktur

---

## 🔒 STATUS

```
STATUS: LOCKED
VERSION: v1.0
CHANGES: ONLY WITH EXPLICIT AJIE APPROVAL
```

---

