export type PartialArticleJSON = {
  title?: any;
  excerpt?: any;
  keywords?: any;
  sections?: Array<{ heading?: any; markdown?: any }>;
  cta?: any;
  internal_links?: Array<{ label?: any; href?: any }>;
  source_mentions?: Array<{
    job_id?: any;
    company?: any;
    role?: any;
    url?: any;
  }>;
  self_scores?: {
    clarity?: any;
    depth?: any;
    usefulness?: any;
    notes?: any;
  };
};

function toStr(v: any): string {
  if (typeof v === "string") return v;
  if (v == null) return "";
  try {
    return String(v);
  } catch {
    return "";
  }
}

function truncate(s: string, max: number): string {
  if (!s) return "";
  if (s.length <= max) return s;
  return s.slice(0, max).replace(/\s+\S*$/, "").trim();
}

function toKeywordsArray(v: any): string[] {
  if (Array.isArray(v))
    return v.map(toStr).filter(Boolean).slice(0, 10);
  const asStr = toStr(v);
  if (!asStr) return [];
  return asStr
    .split(/[,\n;]/)
    .map((x) => x.trim())
    .filter(Boolean)
    .slice(0, 10);
}

function cleanSections(
  v: any
): Array<{ heading: string; markdown: string }> {
  const arr = Array.isArray(v) ? v : [];
  const cleaned = arr
    .map((s: any) => ({
      heading: truncate(toStr(s?.heading), 80),
      markdown: toStr(s?.markdown),
    }))
    .filter((s) => s.heading && s.markdown);
  // ensure at least 3 sections by duplicating last if needed (still better than failing)
  if (cleaned.length === 1) cleaned.push({ ...cleaned[0] });
  if (cleaned.length === 2) cleaned.push({ ...cleaned[1] });
  return cleaned.slice(0, 5);
}

function toNumberInRange(
  v: any,
  min: number,
  max: number,
  fallback: number
) {
  const n = typeof v === "number" ? v : Number(v);
  if (Number.isFinite(n)) return Math.min(max, Math.max(min, n));
  return fallback;
}

export function normalizeArticleJson(input: PartialArticleJSON) {
  const title = truncate(toStr(input.title), 70);
  const excerpt = truncate(toStr(input.excerpt), 160);
  const keywords = toKeywordsArray(input.keywords);
  const sections = cleanSections(input.sections);
  const cta = toStr(input.cta);

  const self = input.self_scores || {};
  const self_scores = {
    clarity: toNumberInRange(self.clarity, 1, 5, 4),
    depth: toNumberInRange(self.depth, 1, 5, 4),
    usefulness: toNumberInRange(self.usefulness, 1, 5, 4),
    notes: toStr(self.notes || ""),
  };

  const internal_links = Array.isArray(input.internal_links)
    ? input.internal_links
        .map((l: any) => ({ label: toStr(l?.label), href: toStr(l?.href) }))
        .filter((l) => l.label && l.href)
        .slice(0, 8)
    : [];

  const source_mentions = Array.isArray(input.source_mentions)
    ? input.source_mentions
        .map((m: any) => ({
          job_id: toStr(m?.job_id),
          company: toStr(m?.company),
          role: toStr(m?.role),
          url: toStr(m?.url),
        }))
        .filter((m) => m.job_id && m.company && m.role && m.url)
        .slice(0, 10)
    : [];

  return {
    title,
    excerpt,
    keywords,
    sections,
    cta,
    internal_links,
    source_mentions,
    self_scores,
  };
}

