import * as syllableMod from "syllable";

/**
 * Resolve syllable function across ESM/CJS shapes:
 * - default export (ESM)
 * - named export 'syllable'
 * - module itself is a function (CJS)
 * If all fail, we fall back to a simple heuristic.
 */
const resolveSyllable = (): ((word: string) => number) | null => {
  if (typeof (syllableMod as any) === "function") return (syllableMod as any);
  if (typeof (syllableMod as any).default === "function")
    return (syllableMod as any).default;
  if (typeof (syllableMod as any).syllable === "function")
    return (syllableMod as any).syllable;
  return null;
};

const syllableFn = resolveSyllable();

/** Fallback heuristic if library interop fails for some reason */
function heuristicSyllable(word: string): number {
  const w = (word || "").toLowerCase();
  if (!w) return 1;
  // very rough heuristic: vowel groups minus silent 'e'
  let count = (w.match(/[aeiouy]+/g) || []).length;
  if (w.endsWith("e")) count = Math.max(1, count - 1);
  return Math.max(1, count);
}

function safeSyllable(word: string): number {
  try {
    if (syllableFn) {
      const n = syllableFn(word);
      if (Number.isFinite(n) && n > 0) return n;
    }
  } catch {}
  return heuristicSyllable(word);
}

export const BANNED_PHRASES = [
  "in today's digital era",
  "without further ado",
  "it cannot be denied that",
  "in order to",
  "needless to say",
];

export function stripBannedPhrases(text: string): string {
  let result = text || "";
  for (const phrase of BANNED_PHRASES) {
    result = result.replace(new RegExp(phrase, "gi"), "");
  }
  return result.trim();
}

// ✅ Word count: naive, do NOT strip headings/bullets/links
export function wordCount(markdown: string): number {
  // only remove code fences (sering panjang & tidak dihitung konten)
  const noCode = (markdown || "").replace(/```[\s\S]*?```/g, " ");
  const words = (noCode.match(/\S+/g) || []).length;
  return words;
}

// ✅ Normalization for Flesch: keep content text
function normalizeForReadability(input: string): string {
  let s = input || "";

  // Remove code blocks & inline code
  s = s.replace(/```[\s\S]*?```/g, " ");
  s = s.replace(/`[^`]*`/g, " ");

  // Replace markdown links [anchor](url) → anchor
  s = s.replace(/\[([^\]]+)\]\(([^)]+)\)/g, "$1");

  // Replace images ![alt](url) → alt
  s = s.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, "$1");

  // Keep headings text (remove the # markers only)
  s = s.replace(/^#{1,6}\s+/gm, "");

  // Keep bullets as normal sentences (remove only the marker)
  s = s.replace(/^\s*[-*+]\s+/gm, "");

  // Collapse whitespace
  s = s.replace(/\s+/g, " ").trim();

  return s;
}

export function fleschReadingEase(text: string): number {
  const clean = normalizeForReadability(text);
  if (!clean) return 0;

  // naive sentence split but robust enough
  let sentences = clean
    .split(/[.!?]+(\s|$)/)
    .filter((s) => s && s.trim().length > 0).length;
  if (sentences < 1) sentences = 1; // clamp

  const wordsArr = clean.split(/\s+/).filter(Boolean);
  const words = wordsArr.length || 1;

  // syllables via safe wrapper (lib if available, else heuristic)
  const syllables =
    wordsArr.reduce((acc, w) => acc + safeSyllable(w), 0) || 1;

  const score =
    206.835 - 1.015 * (words / sentences) - 84.6 * (syllables / words);
  // round to 1 decimal
  return Math.round(score * 10) / 10;
}

// Combined helper for Server Actions
export function computeTextQuality(markdown: string): { wordCount: number; flesch: number } {
  return {
    wordCount: wordCount(markdown),
    flesch: fleschReadingEase(markdown),
  };
}
