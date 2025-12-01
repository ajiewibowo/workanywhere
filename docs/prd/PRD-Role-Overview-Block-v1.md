📦 PRD – Role Overview Block v1

#status/planned
#area/WA.pro programmatic role pages
#priority/high

1) Context

Saat ini halaman role (/remote-jobs/{slug}) sudah:

Menggunakan RoleTemplate.

Menampilkan job list (via LiveJobsBlock).

Menampilkan related roles (via Knowledge Graph).

Tapi hero/overview di atas halaman masih minim, belum memberikan:

Gambaran cepat tentang role (apa, konteks, remote-friendly).

Snapshot skills & tech utama.

Badge kecil untuk seniority / remote level.

Struktur heading yang strong untuk SEO (overview sebelum job list).

Phase 4 butuh Role Overview Block sebagai “wajah” utama sebelum job list, supaya:

User langsung mengerti role ini tentang apa.

Google dapat konteks kuat (heading + descriptive text).

Template siap discale ke ratusan role dengan pengalaman konsisten.

2) Goal

Membuat Role Overview Block di RoleTemplate yang menampilkan hero ringkas (H1 + blurb + badges + tech snapshot) sebelum job list, memakai data yang sudah ada di programmatic config/semantic context.

3) Scope

Termasuk dalam ruang lingkup:

Membuat komponen RoleOverviewBlock (nama bisa mirip) di lib/programmatic/block-composer/*.

Menampilkan:

H1: nama role (remote {Role}) secara proper.

Short SEO blurb (ambil dari config / semantic context / fallback).

Badges sederhana:

Remote-friendliness (misal: “Remote-friendly” / “Fully remote”).

Seniority typical (mid–senior) – boleh static per role group dulu.

Tech snapshot:

3–6 skill/tech chips (ambil dari SemanticContext kalau mudah, kalau belum ter-wire bisa pakai mapping ringan / minimal).

Mengintegrasikan block ini ke RoleTemplate di atas LiveJobsBlock.

4) Out of Scope

Tidak perlu / tidak boleh disentuh:

Job list logic (LiveJobsBlock) – sudah beres di Step 2 & 3.

Knowledge Graph logic (sudah dipakai di RelatedRoles & LiveJobsBlock empty state).

Salary insights, market insights, FAQ JSON-LD (itu block lain Phase 4).

Perubahan di file sakral (app/page.tsx, lib/jobs.ts, middleware.ts, app/layout.tsx, cron, SQL migrations).

Mengubah struktur routing atau layout global.

5) Requirements

Functional Requirements (Apa yang harus terjadi)

Role Overview Block:

Tampil di semua halaman role programmatic.

Menampilkan:

H1: Remote {roleName} atau format lain yang konsisten.

Short blurb: 1–2 kalimat tentang role (source dari config/semantic, dengan fallback safe).

Minimal 1–2 badge kecil (remote-friendly + typical seniority).

Tech snapshot:

3–6 chip text: skill/tech paling relevan (boleh static group v1).

Block tetap tampil meski:

Tidak ada jobs.

SemanticContext untuk role belum lengkap (fallback text aman).

Technical Requirements (File target, constraints, style WA.pro)

Target folder/file (usulan):

lib/programmatic/block-composer/role-overview.tsx

lib/programmatic/templates/role-template.tsx (untuk wiring block baru)

Jangan ubah schema database.

Jangan ubah file sakral.

Style:

Gunakan utility class yang konsisten dengan block lain (Tailwind + shadcn patterns).

Server component (no use client).

Data source:

Utamakan pakai ProgrammaticRoleConfig yang sudah dipakai RoleTemplate.

Jika butuh semantic/skills:

Boleh pakai mapping static kecil di block, atau helper terpisah.

Jangan nambah dependency berat.

Logging:

Tidak perlu logging khusus.

Retry / pagination:

Tidak relevan untuk block ini.

6) Acceptance Criteria

Task dianggap selesai jika:

Semua role programmatic menampilkan Role Overview Block di atas job list.

H1 dan short blurb muncul dan relevan.

Ada minimal 1–2 badge yang konsisten tampil di semua role.

Tech snapshot chips muncul (minimal 3 item bila data tersedia, fallback aman kalau tidak tersedia).

Tidak ada TypeScript error / lint error.

Tidak mengubah behavior LiveJobsBlock dan RelatedRoles.

Tidak ada perubahan di file sakral.

Role tanpa jobs tetap terlihat “hidup” karena overview tetap tampil.

7) Notes / Constraints

Ini v1, jadi boleh mulai sederhana:

Tech snapshot boleh static mapping per role group dulu.

Blurb boleh fallback ke seoDescription atau text pendek generik.

Fokus ke struktur & layout dulu, detail copy bisa di-polish belakangan.

Harus mudah diperluas nanti untuk:

Salary block

Market insights

Skills block detail
tanpa refactor besar.