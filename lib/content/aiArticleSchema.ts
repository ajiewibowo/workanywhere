import { z } from "zod";

export const ArticleSectionSchema = z.object({
  heading: z.coerce.string().min(3),
  markdown: z.coerce.string().min(50),
});

/**
 * Coerce keywords:
 * - Accepts array<string> OR string (comma/semicolon/newline-separated)
 * - Normalizes to array<string>, trimmed, max 10 items
 */
const KeywordsCoerce = z
  .union([z.array(z.string()), z.string()])
  .transform((v) => {
    if (Array.isArray(v)) {
      return v.map((s) => String(s).trim()).filter(Boolean);
    }
    return String(v)
      .split(/[,\n;]/)
      .map((s) => s.trim())
      .filter(Boolean);
  })
  .pipe(z.array(z.string()).min(1).max(10));

export const ArticleSchema = z.object({
  title: z.coerce.string().min(10).max(70),
  excerpt: z.coerce.string().min(50).max(160),
  keywords: KeywordsCoerce,
  sections: z.array(ArticleSectionSchema).min(3).max(5),
  cta: z.coerce.string().min(50),
  internal_links: z
    .array(
      z.object({
        label: z.coerce.string().min(1),
        href: z.coerce.string().min(1), // keep string (some are relative paths); don't enforce URL()
      })
    )
    .optional(),
  source_mentions: z
    .array(
      z.object({
        job_id: z.coerce.string().min(1),
        company: z.coerce.string().min(1),
        role: z.coerce.string().min(1),
        url: z.coerce.string().min(1), // allow relative/redirect-safe strings
      })
    )
    .optional(),
  self_scores: z.object({
    clarity: z.coerce.number().min(1).max(5),
    depth: z.coerce.number().min(1).max(5),
    usefulness: z.coerce.number().min(1).max(5),
    notes: z.coerce.string().optional(),
  }),
});

export type ArticleJSON = z.infer<typeof ArticleSchema>;
