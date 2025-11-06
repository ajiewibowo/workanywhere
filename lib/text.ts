// 🧹 Normalize malformed UTF-8 text from external APIs (RemoteOK, Remotive, etc.)
// Converts "Weâ€™re" → "We're", "ð🖋" → "👋", strips control chars, and normalizes whitespace.
// Preserves newlines as paragraph separators while cleaning up other whitespace.
export function cleanDescription(raw: string | null | undefined): string {
  if (!raw) return "";

  // 1. Perbaiki teks yang "rusak" karena UTF-8 kebaca sebagai Latin-1/Windows-1252.
  //    Contoh: "Weâ€™re" → "We're", "ð🖋" → "👋"
  const fixed = Buffer.from(raw, "binary").toString("utf8");

  // 2. Normalisasi line endings
  let text = fixed.replace(/\r\n/g, "\n").replace(/\r/g, "\n");

  // 3. Buang karakter pengganti rusak (�)
  text = text.replace(/\uFFFD/g, "");

  // 4. Hapus control chars kecuali newline (\n)
  text = text.replace(/[\u0000-\u0009\u000B-\u001F\u007F-\u009F]/g, " ");

  // 5. Rapikan spasi (tapi jangan sentuh newline)
  text = text
    .replace(/[ \t]+/g, " ")       // spasi/tab berlebih jadi 1 spasi
    .replace(/[ \t]+\n/g, "\n")    // spasi di akhir baris dihapus
    .replace(/\n[ \t]+/g, "\n");   // spasi di awal baris dihapus

  // 6. Batasi newline berturut-turut (max 2)
  text = text.replace(/\n{3,}/g, "\n\n");

  return text.trim();
}

