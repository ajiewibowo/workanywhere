# WA.pro – StyleSpec v1

## 1. Brand Voice & Tone Rules

WA.pro menggunakan tone friendly-expert:

- Hangat, helpful, tidak kaku
- Menjelaskan dengan jelas tanpa bertele-tele
- Tidak menjual, tidak mempromosikan, tidak berlebihan
- Percaya diri tapi tidak arogan
- Seperti mentor senior yang menjelaskan suatu peran ke profesional lain

Tone yang harus dipertahankan:

- profesional
- informatif
- ringkas
- ramah

Tone yang harus dihindari:

- salesy / marketing
- clickbait
- opini pribadi
- over-optimistic claims
- AI-ish filler ("In today's fast-paced world…")

## 2. Clarity Rules

Tujuan utama: memastikan maksud kalimat langsung sampai tanpa noise.

Wajib:

- Gunakan kalimat pendek-pendek
- Jaga satu poin per kalimat
- Prioritaskan kata kerja aktif
- Jelaskan konsep secara lugas

Hindari:

- kalimat > 20–24 kata
- nested clause yang panjang (contoh: "which… that… while…")
- frasa ambigu ("in many cases", "it can be said that…")
- pengulangan ide yang sama di satu paragraf

Konversi clarity yang disarankan:

- "This role is essential because…" → cukup "This role is essential for…"
- "In order to" → "to"
- "Due to the fact that" → "because"

## 3. Readability & Structure

Readability harus selalu nyaman dibaca user.

Rules:

- Maksimal 4–5 kalimat per paragraf
- Gunakan daftar/bullet bila menjelaskan lebih dari 3 item
- Hindari paragraf panjang
- Gunakan transisi natural, tidak mencolok

Transition words yang diperbolehkan:

- Additionally
- However
- Meanwhile
- As a result
- In practice

Yang dilarang:

- "Let's explore…"
- "Imagine…"
- "As you can see…"
- "In conclusion…"

## 4. Conciseness Rules

Konten harus padat, tidak verbose.

Wajib dipangkas jika ditemukan:

- filler sentences ("It is important to note that…")
- meta-commentary ("This section explains…")
- over-context that tidak membawa value

Target:

- Pangkas 10–20% kalimat verbose
- Jaga growth ratio micro-rewrite ≤ 1.10x

## 5. Allowed Markdown Structure

Konten WA.pro harus mengikuti semantic blocks yang sudah ditetapkan di Layout Engine v1.

Boleh dipakai:

- ## Heading
- ### Subheading
- unordered lists - / *
- paragraf pendek
- inline emphasis (**bold**)

Tidak boleh dipakai:

- membuat section baru di luar layout
- mengubah urutan block
- menambahkan FAQ baru
- code blocks
- tabel
- numbering otomatis untuk hal yang bukan langkah

Fixer dapat mengedit ISI paragraf, tetapi:

❌ tidak boleh menambah block
❌ tidak boleh menghapus block
❌ tidak boleh memindahkan block

## 6. Forbidden Patterns (Hard Rules)

❌ Redundancy

"strong collaboration skills — you must collaborate with…" → hapus duplikat.

❌ AI Filler

"In the rapidly evolving digital landscape…"
"With the rise of remote work…"
"It is important to understand that…"

❌ Overclaiming

"This role is absolutely critical…"
"This guarantees success…"

❌ Vague Generalities

"Many companies often…"
"This role sometimes requires…"

❌ Chatty / Conversational

"Let's dive in"
"You might wonder…"
"As you can imagine…"

## 7. Sentence Construction Rules

Gunakan:

- Kalimat direct: subject → verb → object
- "You will…" tidak boleh dipakai kecuali pada Responsibilities
- Hindari passive voice berlebihan

Hindari:

- kombinasi frase panjang
- nominalization yang bikin kalimat berat ("utilization", "implementation", "prioritization")
- idiom

Perbaikan default:

- Passive → active jika memungkinkan
- Frase panjang → dua kalimat pendek

## 8. Micro-Fix Rules (Untuk Style Fixer)

Fixer hanya boleh mengubah ≤15% konten.

Fixer boleh:

- memotong kalimat bertele-tele
- memperbaiki flow antar kalimat
- memperbaiki tone yang melenceng
- menyederhanakan kalimat panjang
- merapikan paragraf

Fixer tidak boleh:

- menambah section
- menambah insight baru
- hallucinate dataset atau skill
- memodifikasi data (salary, demand, facts)
- memindahkan urutan block

Growth ratio setelah fix:

→ maksimal +0.10x

Jika growth ratio >0.10x → override STOP.

## 9. Evaluation Metrics (Untuk Style Evaluator)

Evaluator harus memberi skor berikut:

- style_consistency_score: Seberapa selaras dengan tone WA.pro.
- clarity_smoothness_score: Alur kalimat dan paragraf.
- readability_score: Keterbacaan berdasarkan panjang kalimat dan struktur.
- tone_alignment_score: Keselarasan dengan karakter friendly-expert.

Skor minimal sebelum publish:

→ ≥ 7.0 (prefer: 7.5–8.5)

Jika < 7.0 → kirim ke fixer.

## 10. Stability Rules

- Jika skor turun selama dua evaluasi berturut-turut → STOP
- Jika styleFixer menurunkan clarity >0.2 → rollback
- Jika content drift terdeteksi (tone berubah jauh) → STOP
- Tidak boleh ada perubahan panjang konten signifikan

## 11. Examples (Good vs Bad)

BAD:

Remote teams today require strong communication skills across various stakeholders, which means this role is important in ensuring cross-functional collaboration to achieve business goals.

GOOD (per StyleSpec):

Remote teams need clear communication. This role works closely with cross-functional partners to keep work aligned and moving.

END OF SPEC
