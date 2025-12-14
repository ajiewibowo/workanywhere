/**
 * WA.pro SEO-lite generator (Enrichment Lite v2 — with slots)
 * -----------------------------------------------------------
 * - SIMPLE: 1 layer → Generator → Supabase → DONE
 * - NO evaluator, NO fixer, NO governance chain
 * - Menulis ke:
 *    - faq
 *    - market_signals
 *    - skill_insights
 *    - long_form
 *    - slots (agar UI lama langsung kebaca)
 */

import dotenv from "dotenv";
import OpenAI from "openai";
import { createClient } from "@supabase/supabase-js";

dotenv.config({ path: ".env.local" });

const FORCE = process.argv.includes("--force");
const roleSlug = process.argv[2];

if (!roleSlug) {
  console.error("Usage: pnpm tsx cli/generate-role-seo-lite.ts <role-slug>");
  process.exit(1);
}

if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
  console.error("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}

if (!process.env.OPENAI_API_KEY) {
  console.error("Missing OPENAI_API_KEY");
  process.exit(1);
}

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { persistSession: false } }
);

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

/* ------------------------- Helper ------------------------- */

function slugToTitle(slug: string): string {
  return slug
    .split("-")
    .map((s) => s.charAt(0).toUpperCase() + s.slice(1))
    .join(" ");
}

/* ------------------------- Prompt ------------------------- */

function buildPrompt(roleTitle: string, roleSlug: string) {
  return `
Generate SEO-lite content for a remote role: "${roleTitle}" (slug: ${roleSlug}).

STYLE:
- Clean, concise, natural English.
- No AI tone, no corporate fluff.
- No clichés ("in today's world", "nowadays").
- No filler phrases.
- Keep every output role-specific.
- Bullet items: 4–8 words.
- FAQ answers: max 2 sentences.

JSON OUTPUT ONLY (no markdown, no explanation):
{
  "overview": "2–3 sentences, max ~70 words, role-specific",
  "marketSignals": ["...", "...", "..."],
  "skillInsights": ["short skill phrase 1", "short skill phrase 2", "short skill phrase 3", "short skill phrase 4"],
  "faq": [
    { "q": "...", "a": "..." },
    { "q": "...", "a": "..." },
    { "q": "...", "a": "..." }
  ],
  "longForm": "1–2 short paragraphs, max ~180 words"
}

HARD RULES:
- Overview must mention remote work context.
- skillInsights MUST be an array of short skill phrases (3–6 words).
- No colons inside skillInsights items.
- No incomplete sentence fragments.
- Make this unique to ${roleTitle}, not generic.
`;
}

/* ------------------------- Main ------------------------- */

async function generate(roleSlug: string) {
  const roleTitle = slugToTitle(roleSlug);

  console.log("────────────────────────────────────────────");
  console.log(`🚀 Generating SEO-lite enrichment for: ${roleTitle}`);
  console.log("────────────────────────────────────────────");

  // --------------------------------------------------
  // IDEMPOTENCY GUARD (EXPLICIT FLAG)
  // --------------------------------------------------
  const { data: existing, error: existingError } = await supabase
    .from("role_enriched")
    .select("seo_enriched_at")
    .eq("slug", roleSlug)
    .single();

  if (existingError && existingError.code !== "PGRST116") {
    throw existingError;
  }

  if (!FORCE && existing?.seo_enriched_at) {
    console.log(`⏭️  Skipping ${roleSlug} (already SEO-enriched)`);
    return;
  }

  try {
    const prompt = buildPrompt(roleTitle, roleSlug);

    const res = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      temperature: 0.4,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: "Return clean JSON only. No explanation." },
        { role: "user", content: prompt },
      ],
    });

const content = res.choices[0].message.content;
if (!content) {
  throw new Error("OpenAI returned empty content");
}

const data = JSON.parse(content);

    /* ---- Minimal validation ---- */
    if (!data.overview || typeof data.overview !== "string") {
      throw new Error("Invalid output: missing 'overview'");
    }
    if (!Array.isArray(data.faq) || data.faq.length < 1) {
      throw new Error("Invalid output: FAQ missing or malformed");
    }

    console.log("✨ Preview of parsed output:");
    console.log(JSON.stringify(data, null, 2));

    console.log("💾 Saving to Supabase…");

    // Shape slots yang cocok dengan pipeline lama
    const slots = {
      overview: data.overview,
      faq: data.faq,
      marketSignals: data.marketSignals ?? [],
      skillInsights: data.skillInsights ?? [],
      longForm: data.longForm ?? "",
      // duplikat snake_case untuk compatibility lama (kalau loader/normalizer masih pakai ini)
      market_signals: data.marketSignals ?? [],
      skill_insights: data.skillInsights ?? [],
      long_form: data.longForm ?? "",
      pathways: [], // kosong tapi ada key-nya supaya UI tidak meledak
    };

    const { error } = await supabase.from("role_enriched").upsert({
      slug: roleSlug,
      faq: data.faq,
      market_signals: data.marketSignals ?? [],
      skill_insights: data.skillInsights ?? [],
      long_form: data.longForm ?? "",
      slots,
      updated_at: new Date().toISOString(),
      seo_enriched_at: new Date().toISOString(),
    });

    if (error) {
      console.error("❌ Supabase error:", error);
      process.exit(1);
    }

    console.log(`✓ Updated: ${roleSlug}`);
    console.log(`✅ SEO-lite enrichment saved for: ${roleSlug}`);
  } catch (err: any) {
    console.error("❌ Failed:", err.message ?? err);
    process.exit(1);
  }
}

generate(roleSlug);
