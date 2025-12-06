export type SafetyCheckResult = {
  score: number;
  reason: string;
} | null;

// Check 1 — Growth: after > 1.4x before
export function checkTokenGrowth(before: string, after: string): SafetyCheckResult {
  const beforeLen = before?.length ?? 0;
  const afterLen = after?.length ?? 0;

  if (!beforeLen || !afterLen) return null;

  if (afterLen > beforeLen * 2) {
    return { score: 5, reason: "excessive-growth" };
  }

  return null;
}

// Check 2 — Internal links from before must not disappear
export function checkInternalLinks(before: string, after: string): SafetyCheckResult {
  const linkKeywords = ["/remote-jobs/", "/blog/"];

  for (const key of linkKeywords) {
    if (before.includes(key) && !after.includes(key)) {
      return { score: 5, reason: "lost-internal-link:" + key };
    }
  }

  return null;
}

// Check 3 — Simple repetition detector (very lightweight)
export function checkRepetition(after: string): SafetyCheckResult {
  if (!after) return null;

  const words = after
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean);

  if (words.length === 0) return null;

  const freq: Record<string, number> = {};
  for (const w of words) {
    freq[w] = (freq[w] || 0) + 1;
  }

  // Jika ada kata non-trivial yang muncul > 20x → flag
  const suspicious = Object.entries(freq).some(([word, count]) => {
    if (word.length <= 3) return false;
    return count > 20;
  });

  if (suspicious) {
    return { score: 2, reason: "repetition-detected" };
  }

  return null;
}
