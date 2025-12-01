🟩 PRD – Phase 3D: Role Linking Engine v1 (Production Integration)

#status/planned
#area/WApro-programmatic
#priority/Very High

1) Context

WA.pro sudah memiliki 3 mesin semantik yang sangat kuat:

SemanticContext v2 (taxonomy refined) → cluster role yang akurat

Discovery Engine v1 → skill + keyword overlap

Embedding Engine v1 → 1536-dim embeddings per role

Knowledge Graph v1 → adjacency list berbasis combinedScore

Namun semua ini masih di sandbox, belum digunakan untuk:

Job detail page (embed related roles)

Role landing page (Explore related roles)

Company pages (related roles they hire for)

Search refinement (suggested roles)

Sementara job board kelas dunia seperti Wellfound, LinkedIn, Otta, Bahkan Indeed menggunakan internal linking super agresif untuk SEO.

Google SANGAT SUKA:

Halaman yang saling menghubungkan topically

Strong semantic links

Topic clusters (exact yang lu punya)

WA.pro BELUM memanfaatkannya.

Phase 3D akan membuat WA.pro punya Role Linking Engine yang secara otomatis:

✔ Menentukan role-role mirip
✔ Menentukan neighbor roles yang relevan
✔ Muncul di production WA.pro
✔ Meningkatkan crawl depth Google
✔ Membangun topical authority

2) Goal

Mengintegrasikan Knowledge Graph v1 ke dalam WA.pro production untuk menyuplai “Related Roles” secara otomatis di halaman-halaman utama (role pages & job detail).

3) Scope (Termasuk)
A) Menambahkan API minimal untuk supply related roles

API:
GET /api/programmatic/roles/{slug}/related

Output: top related roles (limit 3–5) berdasarkan combinedScore.

B) Menambahkan component UI untuk menampilkan related roles

Tempatnya:

Role Landing Page → di bawah hero, section kecil:

“🔥 Explore related remote roles”

3–5 cards kecil

Menggunakan graph

Job Detail Page → section:

“Similar Remote Roles”

3 cards saja

Minimalis, tidak mengganggu UX

C) Menggunakan Graph v1 dari sandbox (read-only)

Tidak memodifikasi semantic engine.
Tidak memodifikasi embeddings engine.
Graph tidak dihitung ulang di production (read-only).

D) Hard-limit: 3–5 related roles

Agar UI tidak ramai.
(SEO best practice = ≤ 5 internal links per cluster)

4) Out of Scope

Tidak mengupdate semantic engine

Tidak mengupdate embeddings

Tidak menyimpan data ke DB

Tidak memodifikasi cron atau job ingestion

Tidak membuat search relevancy (Phase 3E)

Tidak membangun topic graph global

Tidak menambah 200 roles

Tidak membuat widget besar

5) Requirements
Functional Requirements

API harus menerima slug dan mengembalikan related roles teratas.

Role Landing Page harus menampilkan 3–5 related roles.

Job Detail Page harus menampilkan 3 roles minimal.

Jika role tidak ditemukan → return kosong.

Jika graph belum tersedia → fallback ke Discovery Engine v1.

Technical Requirements (Strict)

Scope file maksimal 5–10 file.

Tidak boleh menyentuh:

app/layout.tsx

middleware.ts

app/page.tsx

lib/jobs.ts

cron scripts

migrations

Semua logic ditempatkan di:

lib/programmatic/role-linking/*
app/api/programmatic/roles/[slug]/related/route.ts
app/(production)/roles/[slug]/components/RelatedRoles.tsx


API read-only (no write).

CombinedScore logic tidak boleh diubah.

6) Acceptance Criteria

Task dianggap selesai jika:

/api/programmatic/roles/{slug}/related mengembalikan:

slug

title

combinedScore

top 3–5 roles

Role page WA.pro production menampilkan section related roles

Job detail page WA.pro menampilkan 3 related roles

Tidak ada error di production log

LCP halaman role tetap < 1.5s

Tidak ada perubahan file sakral

Semua pipeline berjalan tanpa crash

7) Notes / Constraints

Graph integration HARUS read-only (tidak update vector, tidak hit API embedding)

Prioritas: minim perubahan, maksimal SEO value

Internal linking akan memberikan:

better crawl depth

better indexing

stronger topical authority

Related roles sangat kuat menaikkan CTR + user session depth

Ini pondasi Phase 3E:

“AI Guided Job Search”

“Smart Category Expansion”

“Programmatic SEO V4”