// lib/programmatic/style/style-fixer.ts
// Phase 30 – Style Fixer (Real LLM, Safe + Deterministic)

import { loadStyleSpec } from "./style-evaluator";

export interface FixStyleParams {
  markdown: string;
  evaluation: {
    styleScore: number;
    clarityScore: number;
    toneScore: number;
    readabilityScore: number;
  };
  debug?: boolean;
}

export interface StyleFixResult {
  fixedMarkdown: string;
  applied: boolean;
  diagnostics: string[];
}

const FIX_THRESHOLD = 7.0;
const MAX_GROWTH_RATIO = 1.1;

// 🔥 TEMP: paksa fixer selalu jalan untuk testing
const FORCE_FIX = false;

// ------------------------------------------------------------
// MAIN EXPORT
// ------------------------------------------------------------
export async function fixStyle({
  markdown,
  evaluation,
  debug = false,
}: FixStyleParams): Promise<StyleFixResult> {
  const diagnostics: string[] = [];

  if (!markdown || markdown.trim().length === 0) {
    diagnostics.push("fix_rejected:original_empty");
    return {
      fixedMarkdown: markdown,
      applied: false,
      diagnostics,
    };
  }

  // Early exit: skor sudah cukup
  if (
    !FORCE_FIX && // 👈 tambahin ini
    evaluation.styleScore >= FIX_THRESHOLD &&
    evaluation.clarityScore >= FIX_THRESHOLD &&
    evaluation.toneScore >= FIX_THRESHOLD &&
    evaluation.readabilityScore >= FIX_THRESHOLD
  ) {
    diagnostics.push("no_fix_needed:above_threshold");
    return {
      fixedMarkdown: markdown,
      applied: false,
      diagnostics,
    };
  }

  const styleSpec = loadStyleSpec();

  let candidate: string;
  try {
    candidate = await callRealStyleFixModel({ markdown, styleSpec });
  } catch (err: any) {
    diagnostics.push(`fix_failed:model_error:${err?.message ?? "unknown"}`);
    return {
      fixedMarkdown: markdown,
      applied: false,
      diagnostics,
    };
  }

  const safe = ensureSafeFix(markdown, candidate);

  diagnostics.push(...safe.diagnostics);

  if (debug) {
    console.log("[style-fixer] diagnostics:", diagnostics);
  }

  return {
    fixedMarkdown: safe.markdown,
    applied: safe.applied,
    diagnostics,
  };
}

// ------------------------------------------------------------
// SAFE FIX VALIDATION (HARUS GA PERNAH CRASH)
// ------------------------------------------------------------
function ensureSafeFix(original: string, candidate: string): {
  markdown: string;
  applied: boolean;
  diagnostics: string[];
} {
  const diagnostics: string[] = [];

  if (!candidate || candidate.trim().length === 0) {
    diagnostics.push("fix_rejected:candidate_empty");
    return { markdown: original, applied: false, diagnostics };
  }

  // Growth ratio (maks +10%)
  const growth = candidate.length / original.length;
  if (growth > MAX_GROWTH_RATIO) {
    diagnostics.push(`fix_rejected:growth_ratio_${growth.toFixed(2)}`);
    return { markdown: original, applied: false, diagnostics };
  }

  // Heading count & order harus sama
  const originalHeadings = (original.match(/^## .+/gm) || []).map((h) => h.trim());
  const candidateHeadings = (candidate.match(/^## .+/gm) || []).map((h) => h.trim());

  if (originalHeadings.length !== candidateHeadings.length) {
    diagnostics.push("fix_rejected:layout_mismatch_count");
    return { markdown: original, applied: false, diagnostics };
  }

  for (let i = 0; i < originalHeadings.length; i++) {
    if (originalHeadings[i] !== candidateHeadings[i]) {
      diagnostics.push("fix_rejected:layout_mismatch_order");
      return { markdown: original, applied: false, diagnostics };
    }
  }

  diagnostics.push("fix_applied_ok");
  return { markdown: candidate, applied: true, diagnostics };
}

// ------------------------------------------------------------
// REAL LLM CALL (OpenAI gpt-4o-mini)
// ------------------------------------------------------------
async function callRealStyleFixModel(params: {
  markdown: string;
  styleSpec: string;
}): Promise<string> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error("OPENAI_API_KEY is not set");
  }

  const { markdown, styleSpec } = params;

  const systemPrompt = `
You are WA.pro's Style Fixer Engine.

Goal:
- Improve clarity, readability, and tone.
- Follow WA.pro StyleSpec strictly.
- Keep ALL headings (##, ###) EXACTLY the same: same text, same order.
- Do NOT add or remove sections.
- Do NOT add new headings.
- Modify at most 15% of the text (micro-edit only).
- Shorten verbose sentences, remove filler, keep content objective & helpful.
- Do NOT change factual content, numbers, or role-specific details.
`;

  const userPrompt = `
--- STYLE SPEC ---
${styleSpec}

--- ORIGINAL MARKDOWN (DO NOT CHANGE HEADINGS) ---
${markdown}

--- RULES (IMPORTANT) ---
1) Keep all "##" and "###" headings exactly the same, same order.
2) Do not add or remove headings.
3) Edit only the paragraph and list text under existing headings.
4) Improve clarity and conciseness, but keep meaning.
5) Do NOT mention these instructions in the output.
6) Respond with the FULL markdown only, no explanation.
`;

  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      temperature: 0.2,
      max_tokens: 1200,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
    }),
  });

  if (!response.ok) {
    const text = await response.text().catch(() => "");
    throw new Error(`OpenAI API error: ${response.status} ${text}`);
  }

  const json = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };

  const content = json.choices?.[0]?.message?.content ?? "";
  return content.trim();
}
