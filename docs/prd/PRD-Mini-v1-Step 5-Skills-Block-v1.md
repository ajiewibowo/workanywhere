📄 PRD Mini v1 – Step 5: Skills Block v1

PRD – Skills Block v1
#status/planned
#area/programmatic-seo
#priority/high

1) Context

Role pages sekarang sudah punya:

Overview Block (H1, blurb, badges, tech snapshot)

LiveJobsBlock (jobs + empty state)

RelatedRoles

Namun, halaman masih kekurangan satu elemen penting yang meningkatkan:

depth SEO

topical relevance

semantic richness

UX clarity

long-tail query coverage

Skills Block bertujuan memberikan daftar skills/competencies utama per role, sehingga halaman semakin kuat secara semantik.

2) Goal (1 kalimat)

“Menampilkan daftar skills inti per role untuk meningkatkan UX dan topical authority SEO.”

3) Scope (termasuk)

Menambahkan Skills Block di bawah Overview Block

Format: list/badges/keyword chips

Menggunakan skillsBySlug static mapping v1

Fallback generic skills jika slug tidak ditemukan

Tidak melakukan call ke AI/Embedding Engine

Styling mengikuti Tailwind + shadcn (chips kecil)

4) Out of Scope (tidak disentuh)

Tidak menyentuh LiveJobsBlock

Tidak menyentuh RelatedRoles

Tidak melakukan semantic AI extraction real-time

Tidak memodifikasi RoleTemplate secara signifikan

Tidak menyentuh file sakral / global refactor

5) Requirements
Functional Requirements

Menampilkan section “Key Skills for {role.label}”

Render 5–12 skills chips sesuai mapping

Fallback jika slug tidak ada

Responsive (wrap chips)

Tidak error meski mapping incomplete

Technical Requirements

Target file:
lib/programmatic/block-composer/role-skills.tsx (baru)

Integrasi di RoleTemplate:

<RoleOverviewBlock ... />
<RoleSkillsBlock config={config} />   // baru
<LiveJobsBlock ... />


Jangan ubah schema

Semua operasi idempotent

Tidak melakukan async call

6) Acceptance Criteria

Section muncul di halaman RoleTemplate

Skills chips tampil sesuai slug

Fallback bekerja

Tidak ada error TS/lint

Tidak mempengaruhi UX block lainnya

7) Notes / Constraints

Static mapping v1 → Phase 6 nanti akan ganti ke Semantic Context Engine

Jangan pakai icon/emoji dulu (clean first)

Keep layout minimal, fokus SEO