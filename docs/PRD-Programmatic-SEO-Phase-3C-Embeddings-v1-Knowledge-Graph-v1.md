PRD – Programmatic SEO Phase 3C: Embeddings v1 + Knowledge Graph v1

#status/planned
#area/WApro-programmatic
#priority/High

1) Context

Phase 3A dan Phase 3B sudah menyediakan:

SemanticContext (taxonomy refined 15 roles)

Discovery Engine v1 (skill/keyword overlap)

Semantic Viewer

Discovery Viewer

Namun sistem belum memiliki kemampuan “semantic intelligence” berbasis vektor, yaitu:

Representasi numerik tiap role (embedding vector)

Similarity berbasis semantic meaning, bukan hanya skill-overlap

Knowledge Graph yang lebih kaya:

Node = slug

Edges = (overlap score + vector similarity)

Fondasi Internal Linking v2 yang jauh lebih akurat

Fondasi Predictive Indexation (Phase 3E)

Dengan embeddings v1, WA.pro akan memiliki:

Nearest-neighbor search antar roles

Semantic cluster auto-detection

Topic authority map

Internal linking yang “AI-aware” bukan manual

Input lebih kaya untuk Programmatic Content AI Engine

Embeddings = “otak” modern untuk search, linking, ranking.

2) Goal

Membuat Embeddings v1 untuk 15 semantic roles dan menggabungkannya dengan Discovery Engine menjadi Knowledge Graph v1 (adjacency list + similarity scores).

3) Scope (TERMASUK)
A) Embedding Generator v1

Mengambil SemanticContext (skills, keywords, roles)

Membentuk prompt embedding text

Menghasilkan embedding vector (OpenAI 4o-mini embeddings)

Menyimpan hasilnya in-memory sandbox JSON, bukan Supabase

B) Similarity Engine v1

Menghitung cosine similarity antar vector

Menghasilkan ranking related roles berdasarkan embedding similarity

C) Knowledge Graph v1

Node: slug

Edges:

overlapScore (Discovery Engine)

embeddingSimilarity

Graph disimpan sebagai JSON sandbox (bukan DB)

Viewer page untuk debugging graph

D) Viewer Graph v1

Route:

/sandbox/programmatic/semantic/graph


Menampilkan:

adjacency list

similarity weights

combined score

4) Out of Scope

Tidak menyimpan embeddings ke DB

Tidak membuat ANN index (FAISS, Milvus, Redis Vector, dsb)

Tidak memasukkan embeddings ke production AI Engine

Tidak membuat visual graph UI (cukup JSON viewer)

Tidak melakukan batch embeddings 200 roles

5) Requirements
Functional Requirements

Sistem dapat generate embedding vector dari SemanticContext

Vector disimpan ke file JSON (in sandbox)

Sistem dapat menghitung cosine similarity antar vectors

Sistem dapat menggabungkan:

Discovery score

Embedding similarity

Viewer graph dapat menampilkan adjacency list

Technical Requirements
Target files:
lib/sandbox/programmatic/embeddings/generate.ts
lib/sandbox/programmatic/embeddings/vectors.json   (auto-generated)
lib/sandbox/programmatic/embeddings/similarity.ts
lib/sandbox/programmatic/graph/graph.ts
app/sandbox/programmatic/semantic/graph/page.tsx

Rules:

TypeScript strict

Pure functions

No DB access

Tidak menyentuh file sakral

Maks 5–10 file

Tidak ada cron

Embedding disimpan ke vectors.json (sandbox only)

CombinedScore = (embeddingSim * 0.7) + (overlapScore * 0.3)

Prompt Format untuk Embeddings

Buat embedding string seperti:

Role: React Developer
Skills: react, javascript, typescript, jsx, redux, next.js, html, css
Keywords: remote react developer, react developer jobs, react engineer remote
Roles: react developer, frontend developer, software engineer

6) Acceptance Criteria

Embeddings successfully generated untuk 15 roles

vectors.json terisi vector lengkap

Cosine similarity dapat dihitung

Knowledge graph JSON muncul dengan:

slug

top related roles

overlapScore

embeddingSimilarity

combinedScore

Viewer di /sandbox/programmatic/semantic/graph bisa menampilkan adjacency list

Tidak ada perubahan pada production engine

7) Notes / Constraints

Ini adalah Embeddings v1 → simple, clean, lightweight

Jangan over-engineer dulu (tidak perlu ANN, tidak perlu Redis)

Model embeddings yang direkomendasikan: OpenAI 4o-mini-embed

Graph hasilnya akan dipakai di Phase 3D (internal linking)

CombinedScore penting untuk ranking internal linking