.

🟢 PRD – Taxonomy Refinement Phase 3A.2 (20 Roles)

#status/planned
#area/WApro-programmatic
#priority/High

1) Context

Semantic Engine Phase 3A sudah menghasilkan 50 rich SemanticContext roles, dan Discovery Engine v1 Phase 3B telah bekerja dengan baik. Namun, hasil QA awal menunjukkan bahwa beberapa roles:

Memiliki skills “kurang lengkap” atau “terlalu general”

Memiliki keywords tidak konsisten

Skill gap antar role yang seharusnya saling berdekatan (misalnya React vs Frontend vs Fullstack)

Ada roles yang terlalu dominan (skill banyak banget) sehingga mempengaruhi overlap scoring

Ada role yang kurang disambiguasi (misalnya: mobile, cloud, QA)

Sebelum masuk ke Phase 3C (Embeddings + Knowledge Graph), taxonomy harus dalam kondisi:

Bersih

Terstruktur

Akurat

Tidak ada role yang overweight/underweight

Tidak ada duplikasi semantik

Ini memastikan embeddings nanti tidak noise, internal linking v2 akurat, dan indexation engine lebih presisi.

2) Goal

Melakukan refinement 20 SemanticContext roles sehingga lebih akurat, clean, dan siap menjadi fondasi untuk embeddings & knowledge graph.

3) Scope (Termasuk)

Meninjau 20 roles yang paling penting (Engineering + Tech)

Menyempurnakan:

skills

keywords

alternate roles

related roles

Membuat mapping antar roles yang lebih konsisten

Menormalisasi istilah skill (contoh: react.js → react)

Menambah skill gap yang hilang

Menghapus skill yang misleading

Memperbaiki keyword set

Konsolidasi role yang overlap terlalu kuat

Menjaga semua perubahan tetap di sandbox

Target file yang diubah:
lib/sandbox/programmatic/landing/definitions.ts


Atau jika lu split:

lib/sandbox/programmatic/landing/roles/<slug>.ts


(tergantung struktur lu sekarang)

4) Out of Scope

Tidak menyentuh production definitions (200 simple slugs)

Tidak memodifikasi AI Engine v2

Tidak membuat role baru

Tidak menghapus role

Tidak membuat UI baru

Tidak men-touch Discovery Engine

5) Requirements
Functional Requirements:

Setiap SemanticContext role (20 target roles) harus:

Punya minimal 5–8 skills relevan

Punya keywords yang jelas, non-duplicative, non-generic

Punya related roles minimal 2–4

Tidak memiliki istilah skill “aneh” atau tidak relevan

Tidak overweight (skill > 12 kecuali role besar seperti fullstack)

Tidak underweight (kurang dari 4 skill)

Technical Requirements:

Semua update hanya pada sandbox definitions

Semua perubahan harus:

TypeScript strict

JSON-like clean object

Tiap role maintain shape SemanticContext

Logging:

Tidak perlu logging

Idempotency:

Setiap role update harus deterministic

Schema:

Tidak boleh menambah field baru

Tidak boleh merubah nama field

Hanya memperbaiki values

6) Acceptance Criteria

Task dianggap selesai jika:

20 roles sudah direfine (Engineering-oriented)

Skills bersih, akurat, dan konsisten antar roles

Keywords relevan, bukan generic

Related roles lebih logis secara semantik

Setelah refinement:

Overlap untuk role yang seharusnya mirip naik (>=0.35)

Overlap untuk role yang jauh turun (<0.15)

Discovery Engine tetap passing (bisa dipakai untuk testing)

Tidak ada perubahan pada production engine atau DB

7) Notes / Constraints

Ini pekerjaan manual + judgment-based — harus dilakukan dengan intuisi skillset engineering nyata.

Refinement harus natural dan tidak berlebihan.

Jangan membuat skill terlalu banyak hanya untuk meningkatkan overlap.

Buat mapping yang seimbang:
Frontend ↔ React ↔ Fullstack ↔ NodeJS ↔ Typescript
DevOps ↔ SRE ↔ Cloud
Data Engineer ↔ ETL ↔ Big Data

Selalu cek output di viewer setelah update.

🔥 Rekomendasi — 20 Roles yang HARUS direfine (hasil analisis QA lu):
Frontend / UI

react-developer

frontend-developer

react-native-developer

ui-developer

javascript-developer

Backend / Fullstack

backend-developer

fullstack-developer

nodejs-developer

python-developer

golang-developer

Mobile

mobile-developer

android-developer

ios-developer

Cloud / DevOps

devops-engineer

sre-engineer

cloud-engineer

platform-engineer

Data

data-engineer

etl-engineer

database-engineer

Ini 20 roles yang paling krusial untuk semantic graph nanti.