/**
 * Local readability improver for markdown WITHOUT using LLM.
 * - Splits long sentences at commas/semicolons/conjunctions.
 * - If still long, hard-split every ~12 words.
 * - Ensures bullet items end with a period.
 * - Optional "bulletize" mode: convert dense paragraphs into short bullet lists.
 * - Skips headings and code blocks.
 */

const CONJ_SPLIT =
  /\b(and|or|but|which|that|because|while|when|then|therefore|however)\b/i;

export function autoSimplifyMarkdown(
  input: string,
  opts?: { bulletize?: boolean }
): string {
  if (!input) return "";
  const bulletize = !!opts?.bulletize;

  const lines = input.split("\n");
  const out: string[] = [];
  let inCode = false;

  for (let raw of lines) {
    const line = raw ?? "";

    // Toggle code fence blocks
    if (/^\s*```/.test(line)) {
      inCode = !inCode;
      out.push(line);
      continue;
    }

    // Keep headings untouched
    if (!inCode && /^#{1,6}\s+/.test(line)) {
      out.push(line);
      continue;
    }

    // Bullet items: ensure period at end
    if (!inCode && /^\s*[-*+]\s+/.test(line)) {
      let item = line.trimEnd();
      if (!/[.!?]$/.test(item)) item = item + ".";
      out.push(item);
      continue;
    }

    if (inCode) {
      out.push(line);
      continue;
    }

    // Paragraph handling
    const simplified = simplifyParagraph(line, bulletize);
    out.push(simplified);
  }

  return out.join("\n");
}

function simplifyParagraph(p: string, bulletize: boolean): string {
  const text = (p || "").trim();
  if (!text) return "";

  // Split to sentences
  const sentences = sentenceSplit(text)
    .flatMap((s) => splitAtConjunctions(s))
    .flatMap((s) => hardSplitByWordCount(s, 14)); // final guard

  // Bulletize mode: turn dense paragraphs into bullets (skip if single short sentence)
  if (bulletize && sentences.length >= 2) {
    const bullets = sentences.map((s) => {
      let t = s.trim();
      // Make sure each bullet is a single short sentence (<= 14 words)
      const parts = hardSplitByWordCount(t, 14);
      t = parts[0].trim();
      if (!/[.!?]$/.test(t)) t += ".";
      return `- ${t}`;
    });
    return bullets.join("\n");
  }

  // Recompose paragraph with proper periods
  const recomposed = sentences
    .map((s) => {
      let t = s.trim();
      if (!t) return "";
      if (!/[.!?]$/.test(t)) t += ".";
      return t;
    })
    .filter(Boolean)
    .join(" ");
  return recomposed;
}

function sentenceSplit(paragraph: string): string[] {
  const parts = paragraph.split(/([.!?])\s+/);
  if (parts.length <= 1) return [paragraph];
  const out: string[] = [];
  for (let i = 0; i < parts.length; i += 2) {
    const s = (parts[i] || "").trim();
    const end = (parts[i + 1] || "").trim();
    if (!s) continue;
    out.push(end ? `${s}${end}` : s);
  }
  return out;
}

function splitAtConjunctions(sentence: string): string[] {
  const wc = wordCountQuick(sentence);
  if (wc <= 20) return [sentence];

  // Try to split on commas/semicolons first
  let segs = sentence.split(/[,;]\s+/);
  if (segs.length > 1) {
    return segs.map((s) => s.trim()).filter(Boolean);
  }

  // Then try conjunction pattern
  segs = sentence.split(CONJ_SPLIT).filter(Boolean);
  if (segs.length > 1) {
    return segs.map((s) => s.trim()).filter(Boolean);
  }

  return [sentence];
}

function hardSplitByWordCount(sentence: string, maxWords = 14): string[] {
  const words = sentence.split(/\s+/).filter(Boolean);
  if (words.length <= maxWords) return [sentence.trim()];

  const out: string[] = [];
  for (let i = 0; i < words.length; i += maxWords) {
    const chunk = words.slice(i, i + maxWords).join(" ").trim();
    if (chunk) out.push(chunk);
  }
  return out;
}

function wordCountQuick(s: string): number {
  return (s.match(/\S+/g) || []).length;
}
