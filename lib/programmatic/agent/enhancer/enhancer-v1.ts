// lib/programmatic/agent/enhancer/enhancer-v1.ts
import OpenAI from "openai";
import {
  generateLayoutV1,
  type LayoutEngineOutput,
} from "@/lib/programmatic/layout/layout-engine-v1";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export interface EnhancementResult {
  enhanced: string;
  reasons: string[];
  // Phase 25/26: optional layout info (non-breaking)
  layout?: LayoutEngineOutput;
}

export async function enhanceContentV1(input: {
  slug: string;
  original: string;
  rewritten: string;
}): Promise<EnhancementResult> {
  const { slug, original, rewritten } = input;

  const prompt = `
You are WA.PRO's SEO Enhancement Agent.

Your job is to semantically enrich content while keeping its meaning intact.

INPUT SLUG:

${slug}

ORIGINAL CONTENT:

${original}

REWRITTEN CONTENT:

${rewritten}

---

TASK:

1. Improve depth, clarity, and structure.

2. Maintain meaning. Do NOT add new factual claims.

3. Add subtle SEO-strengthening phrasing.

4. Add micro-subsections ONLY IF needed (max 2).

5. Output ONLY enhanced markdown.

6. Then provide list of reasons: what was improved?

FORMAT:

<enhanced>
...
</enhanced>

<reasons>
- reason 1
- reason 2
</reasons>
`;

  const response = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    temperature: 0.2,
    messages: [{ role: "user", content: prompt }],
  });

  const content = response.choices[0].message.content || "";

  const enhanced = extractTag(content, "enhanced");
  const reasons = extractTag(content, "reasons")
    .split("\n")
    .map((r) => r.replace(/^- /, "").trim())
    .filter(Boolean);

  // --- Phase 25/26 skeleton: generate layout metadata (no content change) ---
  const layout = generateLayoutV1({
    slug,
    // V1: belum punya evaluation di enhancer, jadi kirim undefined dulu.
    evaluation: undefined,
  });
  
  return { enhanced, reasons, layout };
}

function extractTag(text: string, tag: string): string {
  const start = text.indexOf(`<${tag}>`);
  const end = text.indexOf(`</${tag}>`);
  if (start === -1 || end === -1) return "";
  return text.substring(start + tag.length + 2, end).trim();
}
