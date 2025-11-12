// Strong readability shapers: word simplifier + global short-sentence re-chunker

const REPLACE_MAP: Array<[RegExp, string]> = [
  [/\butilization\b/gi, "use"],
  [/\butilize(d|s|ing)?\b/gi, "use"],
  [/\bleverage(d|s|ing)?\b/gi, "use"],
  [/\bapproximately\b/gi, "about"],
  [/\butilising\b/gi, "using"],
  [/\bfacilitat(e|es|ed|ing)\b/gi, "help"],
  [/\benable(s|d|ment)?\b/gi, "allow"],
  [/\bcapabilit(y|ies)\b/gi, "ability"],
  [/\bmethodolog(y|ies)\b/gi, "method"],
  [/\bfunctionalit(y|ies)\b/gi, "feature"],
  [/\bcomprehensive\b/gi, "complete"],
  [/\bgranular\b/gi, "detailed"],
  [/\bholistic\b/gi, "complete"],
  [/\brobust\b/gi, "strong"],
  [/\bstreamlin(e|ed|ing)\b/gi, "simplify"],
  [/\boptimi[sz]e(d|s|ing)?\b/gi, "improve"],
  [/\baccelerat(e|ed|es|ing)\b/gi, "speed up"],
  [/\binitiative\b/gi, "plan"],
  [/\bparadigm\b/gi, "model"],
  [/\bscalabl(e|ility)\b/gi, "scalable"],
  [/\bmission[-\s]?critical\b/gi, "critical"],
  [/\bstate[-\s]?of[-\s]?the[-\s]?art\b/gi, "advanced"],
  [/\bworld[-\s]?class\b/gi, "great"],
  [/\bstakeholder(s)?\b/gi, "people"],
  [/\bsynergy\b/gi, "teamwork"],
  [/\becosystem\b/gi, "tools"],
  [/\bfacilit(y|ies)\b/gi, "place"],
  [/\bapproximately\b/gi, "about"],
  [/\bendeavor(s|ed|ing)?\b/gi, "try"],
  [/\bprocure(ment)?\b/gi, "buy"],
  [/\bexpedite(d|s|ing)?\b/gi, "speed up"],
  [/\bdeliverable(s)?\b/gi, "result"],
  [/\bartifact(s)?\b/gi, "file"],
  [/\bcommence(s|d|ment)?\b/gi, "start"],
  [/\bterminate(s|d|ion)?\b/gi, "end"],
  [/\bsubsequent(ly)?\b/gi, "later"],
  [/\bprior to\b/gi, "before"],
  [/\bdue to\b/gi, "because of"],
  [/\bwith respect to\b/gi, "about"],
  [/\bnotwithstanding\b/gi, "despite"],
];

export function simplifyVocabulary(md: string): string {
  let out = md ?? "";
  for (const [pat, rep] of REPLACE_MAP) out = out.replace(pat, rep);
  // Also split ultra-long words into two simpler words (very rough heuristic)
  out = out.replace(/\b([a-z]{13,})\b/gi, (m) => {
    const mid = Math.floor(m.length / 2);
    return m.slice(0, mid) + " " + m.slice(mid);
  });
  return out;
}

export function shortenSentencesGlobal(md: string, opts?: { target?: number, maxBulletChunks?: number, maxDropRatio?: number }): string {
  const target = Math.max(8, Math.min(14, opts?.target ?? 12));
  const maxBulletChunks = Math.max(1, Math.min(5, opts?.maxBulletChunks ?? 3)); // emit up to 3 short bullets per original bullet line
  const maxDropRatio = Math.max(0.2, Math.min(0.9, opts?.maxDropRatio ?? 0.6)); // do not allow >40% drop (keep at least 60%)

  const originalWC = (md.match(/\S+/g) || []).length;

  const lines = (md || "").split("\n");
  const out: string[] = [];
  let inCode = false;

  const ensurePeriod = (s: string) => {
    const t = s.trim();
    return /[.!?]$/.test(t) ? t : t + ".";
  };

  const sentenceSplitLoose = (paragraph: string): string[] => {
    const parts = paragraph.split(/([.!?])\s+/);
    if (parts.length <= 1) return [paragraph];
    const arr: string[] = [];
    for (let i = 0; i < parts.length; i += 2) {
      const s = (parts[i] || "").trim();
      const end = (parts[i + 1] || "").trim();
      if (!s) continue;
      arr.push(end ? `${s}${end}` : s);
    }
    return arr;
  };

  const hardWrap = (words: string[], size = target): string[] => {
    const arr: string[] = [];
    for (let i = 0; i < words.length; i += size) {
      arr.push(words.slice(i, i + size).join(" "));
    }
    return arr;
  };

  for (let raw of lines) {
    const line = raw ?? "";

    if (/^\s*```/.test(line)) { inCode = !inCode; out.push(line); continue; }
    if (inCode) { out.push(line); continue; }
    if (/^#{1,6}\s+/.test(line)) { out.push(line); continue; }

    // Bullet line: split text into chunks and emit up to N bullets to avoid losing content
    if (/^\s*[-*+]\s+/.test(line)) {
      const txt = line.replace(/^(\s*[-*+]\s+)/, "");
      const words = txt.split(/\s+/).filter(Boolean);
      const chunks = hardWrap(words, target);
      const limited = chunks.slice(0, maxBulletChunks); // keep more than 1 chunk
      for (const c of limited) {
        const one = ensurePeriod(c);
        out.push(`- ${one}`);
      }
      continue;
    }

    // Normal paragraph line
    const sentences = sentenceSplitLoose(line)
      .flatMap(s => {
        const words = s.split(/\s+/).filter(Boolean);
        if (words.length <= target) return [ensurePeriod(s)];
        return hardWrap(words, target).map(ensurePeriod);
      });

    out.push(sentences.join(" "));
  }

  const result = out.join("\n");
  const newWC = (result.match(/\S+/g) || []).length;

  // Safeguard: if drop > 40%, return original (non-destructive)
  if (newWC < originalWC * maxDropRatio) {
    return md;
  }
  return result;
}

