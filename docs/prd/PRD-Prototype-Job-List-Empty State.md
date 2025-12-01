#status/planned
#area/WA.pro programmatic sandbox
#priority/high

1) Context

Phase 4 membutuhkan job list yang rapi dan reliable untuk setiap role, tetapi saat ini RoleTemplate production belum aman disentuh. Maka kita membuat sandbox prototype untuk:

Menguji cara fetch jobs per role slug

Menguji bagaimana job card dirender

Menentukan empty state yang proper untuk role tanpa job

Memberikan pondasi UI & helper sebelum integrasi ke RoleTemplate v2

Ini mencegah kita mengacak-acak production terlalu awal dan memastikan eksekusi Phase 4 aman dan predictable.

2) Goal

Membuat sandbox helper & viewer untuk menampilkan job list + empty state berdasarkan role slug, tanpa menyentuh file sakral.

3) Scope

Termasuk dalam ruang lingkup:

Helper sandbox untuk fetch jobs berdasarkan role slug

Mapping job raw → tipe ringan sandbox

Page sandbox untuk melihat job list per role

Komponen sandbox JobCard sederhana

Empty state message jika tidak ada job

Route sandbox: /sandbox/programmatic/roles/[slug]/jobs

4) Out of Scope

Tidak perlu / tidak boleh disentuh:

RoleTemplate production (lib/programmatic/templates/role-template.tsx)

lib/jobs.ts (hanya boleh read-only)

File sakral:

app/page.tsx

middleware.ts

app/layout.tsx

Cron scripts

SQL migrations

Tidak perlu integrasi dengan knowledge graph

Tidak perlu UI/UX styling lengkap

Tidak perlu pagination atau search filter

5) Requirements
Functional Requirements

getJobsForProgrammaticRoleSlug(slug) mengembalikan daftar job untuk role tertentu

Jika jobs > 0 → tampilkan list JobCard

Jika jobs = 0 → tampilkan empty state dengan pesan jelas

Route sandbox menerima param [slug] dan merender dengan benar

Komponen JobCard menampilkan info dasar: title, company, location, apply link

Technical Requirements

Target folder/file:

lib/sandbox/programmatic/jobs/get-role-jobs.ts
lib/sandbox/programmatic/jobs/job-card.tsx
app/sandbox/programmatic/roles/[slug]/jobs/page.tsx


Tidak boleh mengubah file sakral atau production template

Tidak boleh membuat query SQL manual

Allowed: read-only import dari lib/jobs.ts

Logging minimal dan tidak noisy

Semua operasi idempotent (memanggil helper 2–3x tidak menyebabkan perbedaan state)

Tidak perlu retry rules

Tidak perlu pagination

Tidak ada CLI / cron

6) Acceptance Criteria

Task dianggap selesai jika:

Sandbox route /sandbox/programmatic/roles/[slug]/jobs dapat diakses

Role dengan job → menampilkan job list yang benar

Role tanpa job → menampilkan empty state yang jelas

Data job tidak corrupt, mapping berjalan aman

Tidak ada perubahan di file sakral

Maksimal 5–10 file tersentuh

Tidak ada TypeScript error

Tidak ada lint/hydration error

7) Notes / Constraints

Fokus testing dan eksplorasi di sandbox

Jangan pernah menyentuh RoleTemplate sampai Step 1 verified

Helper sandbox boleh memakai placeholder logic kalau lib/jobs.ts tidak tersedia

Empty state harus elegan dan guidance-friendly

Step berikutnya setelah ini → integrasi ke RoleTemplate v2 (Phase 4)