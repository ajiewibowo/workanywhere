// lib/programmatic/data/slot-normalizer.ts
// MODE: server-only
// Normalizer v2 — memastikan semua field slot punya fallback yang aman & konsisten.

export interface NormalizedSlot {
  overview: string;
  keySkills: string[];
  responsibilities: string[];
  marketInsights: string;
  faq: { question: string; answer: string }[];
  pathways: string[];
  signals: {
    trend: string | null;
    demandLevel: string | null;
  };
  insightsLongform: string;
}

export function normalizeSlot(raw: any = {}): NormalizedSlot {
  // Helper: pastikan array valid
  const arr = (value: any) => (Array.isArray(value) ? value : []);

  // Helper: pastikan string valid
  const str = (value: any) => (typeof value === "string" ? value : "");

  // Helper: normalize FAQ
  const faq = () => {
    if (!Array.isArray(raw.faq)) return [];
    return raw.faq
      .filter((x: any) => x && typeof x === "object")
      .map((x: any) => ({
        question: typeof x.question === "string" ? x.question : "",
        answer: typeof x.answer === "string" ? x.answer : "",
      }));
  };

  return {
    overview: str(raw.overview),
    keySkills: arr(raw.keySkills),
    responsibilities: arr(raw.responsibilities),
    marketInsights: str(raw.marketInsights),

    faq: faq(),

    pathways: arr(raw.pathways),

    signals: {
      trend:
        raw?.signals?.trend && typeof raw.signals.trend === "string"
          ? raw.signals.trend
          : null,
      demandLevel:
        raw?.signals?.demandLevel &&
        typeof raw.signals.demandLevel === "string"
          ? raw.signals.demandLevel
          : null,
    },

    insightsLongform: str(raw.insightsLongform),
  };
}
