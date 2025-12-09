/**
 * WA.pro SEO-lite generator (FINAL SIMPLE VERSION)
 * - English
 * - no AI-slop
 * - uses OpenAI + Supabase directly
 */

import dotenv from "dotenv";
import OpenAI from "openai";
import { createClient } from "@supabase/supabase-js";

// Load .env.local (kalau sudah diinject global, ini tetap aman)
dotenv.config({ path: ".env.local" });

const role = process.argv[2];

if (!role) {
  console.error("Usage: pnpm tsx cli/generate-role-seo-lite.ts <role-slug>");
  process.exit(1);
}

if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
  console.error(
    "Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local",
  );
  process.exit(1);
}

// Supabase client (service role) – direct, tanpa lib/supabase/*
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  {
    auth: { persistSession: false },
  },
);

// OpenAI client
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

async function generateSeoLite(roleSlug: string) {
  const prompt = `
Generate SEO-lite content for the role "${roleSlug}".

STYLE RULES:
- Clean, simple, natural English.
- Zero AI tone. No corporate fluff.
- Avoid clichés and generic filler.
- FAQ answers: max 2 short sentences.
- Bullet points: 4–8 words.
- Long form: max 3 short sentences.

IMPORTANT - skillInsights MUST be:
- Array of short skill phrases (3-6 words each)
- Each item is a standalone skill phrase
- NO colons (:)
- NO sentence fragments like "Core skills:" or "and solid technical fundamentals."
- NO multi-line sentences split across items

Good examples:
- "Problem-solving & clear communication"
- "Modern frontend stack (React, TypeScript)"
- "Async collaboration in remote teams"
- "API design & microservices architecture"

Bad examples (DO NOT DO THIS):
- "Core skills: problem-solving," (has colon, incomplete)
- "and solid technical fundamentals." (sentence fragment)
- "You need to be good at coding" (too wordy)

JSON OUTPUT ONLY:
{
  "faq": [
    { "q": "...", "a": "..." },
    { "q": "...", "a": "..." },
    { "q": "...", "a": "..." }
  ],
  "marketSignals": ["...", "...", "..."],
  "skillInsights": ["short skill phrase 1", "short skill phrase 2", "short skill phrase 3", "short skill phrase 4"],
  "longForm": "..."
}
`;

  const res = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    temperature: 0.5,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: "Write concise, human, non-AI-slop text." },
      { role: "user", content: prompt },
    ],
  });

  const data = JSON.parse(res.choices[0].message.content);

  const { error } = await supabase
    .from("role_enriched")
    .upsert({
      slug: roleSlug, // ✅ pakai kolom "slug" dari schema
      faq: data.faq,
      market_signals: data.marketSignals,
      skill_insights: data.skillInsights,
      long_form: data.longForm,
      updated_at: new Date().toISOString(),
    });

  if (error) {
    console.error("❌ Supabase error:", error);
    process.exit(1);
  }

  console.log(`✅ SEO-lite saved for: ${roleSlug}`);
}

generateSeoLite(role);
