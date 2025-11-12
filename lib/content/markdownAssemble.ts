// Simple, explicit assembler — includes title, excerpt, ALL sections, then CTA

export type ArticleSection = { heading: string; markdown: string };

export type ArticleLike = {
  title: string;
  excerpt: string;
  sections: ArticleSection[];
  cta: string;
};

export function toMarkdownFromJson(article: ArticleLike): string {
  const title = (article.title || "").trim();
  const excerpt = (article.excerpt || "").trim();
  const sections = Array.isArray(article.sections) ? article.sections : [];
  const cta = (article.cta || "").trim();

  let md = "";
  if (title) md += `# ${title}\n\n`;
  if (excerpt) md += `${excerpt}\n\n`;

  for (const s of sections) {
    const h = (s?.heading || "").trim();
    const body = (s?.markdown || "").trim();
    if (h) md += `## ${h}\n\n`;
    if (body) md += `${body}\n\n`;
  }

  if (cta) {
    md += `---\n\n${cta}\n`;
  }

  return md.trim();
}

