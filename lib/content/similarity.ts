export function jaccardShingleSim(a: string, b: string, k = 5): number {
  const shingle = (text: string) => {
    const words = text.toLowerCase().split(/\s+/);
    const shingles = new Set<string>();
    for (let i = 0; i < words.length - k; i++)
      shingles.add(words.slice(i, i + k).join(" "));
    return shingles;
  };
  const A = shingle(a),
    B = shingle(b);
  const intersection = [...A].filter((x) => B.has(x)).length;
  const union = new Set([...A, ...B]).size;
  return union === 0 ? 0 : intersection / union;
}

export function toMarkdownFromJson(article: any): string {
  const sections = article.sections
    .map((s: any) => `## ${s.heading}\n\n${s.markdown}`)
    .join("\n\n");
  return `# ${article.title}\n\n${article.excerpt}\n\n${sections}\n\n${article.cta}`;
}

