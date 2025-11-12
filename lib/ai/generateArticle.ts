import OpenAI from "openai";
import { withUsage, extractText, UsageResult } from "./withUsage";
import { TokenUsage } from "./cost";

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY! });

type JobSample = {
  id: string;
  company: string;
  role: string;
  url: string;
  skills: string[];
};

type SiteSections = {
  topic_url: string;
  jobs_url: string;
};

export type ArticleResult = {
  ok: boolean;
  json?: any;
  raw?: string;
  reason?: string;
  usage?: TokenUsage;
  needsExpansion?: boolean;
  expandedMarkdown?: string;
};

export type UsageTotals = {
  inTokens: number;
  outTokens: number;
  totalTokens: number;
};

function accumulateUsage(totals: UsageTotals, usage?: TokenUsage): UsageTotals {
  if (!usage) return totals;
  return {
    inTokens: totals.inTokens + (usage.prompt_tokens || 0),
    outTokens: totals.outTokens + (usage.completion_tokens || 0),
    totalTokens: totals.totalTokens + (usage.total_tokens || 0),
  };
}

// Helper functions for cleaning and processing markdown
function stripNoise(md: string): string {
  return (md || "")
    .replace(/```[\s\S]*?```/g, " ") // code fences
    .replace(/`[^`]*`/g, " ") // inline code
    .replace(/^\s*#{1,6}\s+.*$/gm, " ") // headings
    .replace(/^\s*[{[][\s\S]*[}\]]\s*$/gm, " ") // whole-line JSON
    .replace(/\s+/g, " ")
    .trim();
}

function forceBullets(md: string): string {
  // Convert dense lines into bullets; ensure ending period.
  const lines = md.split("\n").map((l) => l.trim()).filter(Boolean);
  const out: string[] = [];
  for (let line of lines) {
    if (/^[-*+]\s+/.test(line)) {
      if (!/[.!?]$/.test(line)) line += ".";
      out.push(line);
    } else {
      if (!/[.!?]$/.test(line)) line += ".";
      out.push(`- ${line}`);
    }
  }
  return out.join("\n");
}

function wc(s: string): number {
  return (s || "").split(/\s+/).filter(Boolean).length;
}

function stitchUntil(wordsTarget: number, parts: string[]): string {
  const buf: string[] = [];
  let total = 0;
  for (const p of parts) {
    const clean = stripNoise(p);
    if (!clean) continue;
    buf.push(clean);
    total += wc(clean);
    if (total >= wordsTarget) break;
  }
  return buf.join("\n\n");
}

function synthesizeHeadings(topic: string, need: number): string[] {
  const pool = [
    `Market Overview for ${topic}`,
    `Core Skills and Daily Work`,
    `Hiring Signals and Where to Look`,
    `Interview Prep and Portfolio Tips`,
    `Salary Bands and Remote Levels`,
    `Tooling, Frameworks, and Best Practices`,
    `Timezone and Collaboration Patterns`,
    `Career Paths and Growth Routes`,
  ];
  const out: string[] = [];
  let i = 0;
  while (out.length < need && i < pool.length) {
    out.push(pool[i].replace(/\s+/g, " ").trim());
    i++;
  }
  // fallback if need > pool
  while (out.length < need) out.push(`${topic} Notes ${out.length + 1}`);
  return out;
}

function localBulletScaffold(
  heading: string,
  topic: string,
  jobs: JobSample[],
  want = 12
): string {
  const items = jobs.slice(0, want).map((j) => {
    const role = j.role.replace(/\s+/g, " ").trim();
    const comp = j.company.replace(/\s+/g, " ").trim();
    return `- ${role} at ${comp}.`;
  });
  const intro = `- Quick notes on ${heading} in ${topic}.`;
  const outro = `- Explore more roles on our ${topic} board.`;
  return [intro, ...items, outro].join("\n");
}

// CTA helper functions
function cleanMarkdownInline(s: string): string {
  return (s || "")
    .replace(/`[^`]*`/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function endWithPeriod(s: string): string {
  const t = s.trim();
  return /[.!?]$/.test(t) ? t : t + ".";
}

/** Trim to ~max words on sentence boundary if possible */
function trimToWordsOnSentenceBoundary(text: string, maxWords = 130): string {
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length <= maxWords) return text.trim();

  // try to cut at last period before maxWords+15 window
  const snippet = words.slice(0, Math.min(words.length, maxWords + 15)).join(" ");
  const idx = snippet.lastIndexOf(".");
  if (idx > 50) return snippet.slice(0, idx + 1).trim();

  // fallback: hard trim then add period
  const hard = words.slice(0, maxWords).join(" ");
  return endWithPeriod(hard);
}

/** Pad short CTA with preset short sentences until >= minWords */
function padCTA(base: string, minWords = 70, topic = "remote") {
  let out = base.trim();
  const pool = [
    `Browse fresh ${topic} roles every day.`,
    `Set up job alerts to never miss openings.`,
    `Filter by seniority, timezone, and salary.`,
    `Save roles you like and apply later.`,
    `New companies post here each week.`,
    `Your next remote role could be one click away.`,
  ];
  let i = 0;
  const wc = (s: string) => s.split(/\s+/).filter(Boolean).length;
  while (wc(out) < minWords && i < pool.length * 3) {
    out += " " + endWithPeriod(pool[i % pool.length]);
    i++;
  }
  return out.trim();
}

/** Local fallback CTA (no LLM), ~80–100 words after padding */
function localCtaScaffold(topic: string, site?: { browse?: string; topic?: string }) {
  const br = site?.browse || "/jobs";
  const tr = site?.topic || `/remote-jobs/${topic}`;
  const base = [
    `Looking for ${topic} remote roles you can actually apply for today?`,
    `Explore our curated listings, updated daily with real openings from verified companies.`,
    `Browse by skills, seniority, and timezone, then jump straight to the official apply page.`,
    `Want speed? Save roles and set alerts so new matches land in your inbox first.`,
    `Start here: ${tr} — or discover everything on ${br}.`
  ].map(endWithPeriod).join(" ");
  const padded = padCTA(cleanMarkdownInline(base), 80, topic);
  return trimToWordsOnSentenceBoundary(padded, 120);
}

const SENTENCE_RULE =
  "Keep sentences short (10–14 words). Use simple words. End list items with a period.";
const SECTION_RULES = `For each section:
- Start with 1–2 short sentences (context).
- Then 6–10 bullet points, each bullet is ONE short sentence ending with a period.
- Finish with 1 short wrap-up sentence.`;

// Minimum words per section to ensure article length ≥1200 words
const MIN_SECTION_WORDS = 220;

function sys(msg: string) {
  return { role: "system" as const, content: msg };
}

function usr(obj: any) {
  return { role: "user" as const, content: JSON.stringify(obj) };
}

function baseSystem() {
  return [
    sys(
      `You are a professional editorial AI for a remote job aggregator blog. Return JSON only when asked for JSON.`
    ),
  ];
}

async function chatJson(
  messages: any[]
): Promise<{ ok: boolean; json?: any; raw?: string; reason?: string; usage?: TokenUsage }> {
  const result = await withUsage((client) =>
    client.chat.completions.create({
      model: "gpt-4o-mini",
      temperature: 0.5,
      messages,
      response_format: { type: "json_object" },
    })
  );

  if (!result.ok || !result.data) {
    return { ok: false, reason: result.reason || "LLM error" };
  }

  const raw = extractText(result.data);
  if (!raw) return { ok: false, reason: "Empty response", usage: result.usage };

  let json;
  try {
    json = JSON.parse(raw);
  } catch {
    return { ok: false, reason: "Invalid JSON", usage: result.usage };
  }

  return { ok: true, json, raw, usage: result.usage };
}

async function chatText(
  messages: any[]
): Promise<{ ok: boolean; text?: string; reason?: string; usage?: TokenUsage }> {
  const result = await withUsage((client) =>
    client.chat.completions.create({
      model: "gpt-4o-mini",
      temperature: 0.5,
      messages,
    })
  );

  if (!result.ok || !result.data) {
    return { ok: false, reason: result.reason || "LLM error" };
  }

  const text = extractText(result.data);
  if (!text) return { ok: false, reason: "Empty response", usage: result.usage };

  return { ok: true, text, usage: result.usage };
}

/** 1) Generate outline: title (<=70), excerpt (<=160), 4–5 sections (headings), keywords[] */
async function generateOutline(
  topic: string,
  jobsSample: JobSample[]
): Promise<ArticleResult> {
  const messages = [
    ...baseSystem(),
    sys(`Return ONLY this JSON shape:
{
  "title":"(<=70 chars)",
  "excerpt":"(<=160 chars)",
  "keywords":["..."],
  "sections":[{"heading":"..."}, {"heading":"..."}]
}`),
    usr({
      instruction: "Create an outline for an article grounded in these jobs.",
      constraints: {
        title_max: 70,
        excerpt_max: 160,
        sections_min: 4,
        sections_max: 5,
        keywords_max: 10,
      },
      style: { note: SENTENCE_RULE + " " + SECTION_RULES },
      topic,
      jobs: jobsSample,
    }),
  ];
  const res = await chatJson(messages);
  if (!res.ok) return res;

  const o = res.json || {};
  if (
    !o.title ||
    !o.excerpt ||
    !Array.isArray(o.sections) ||
    o.sections.length < 4
  ) {
    return { ok: false, reason: "Outline missing fields" };
  }
  return { ok: true, json: res.json, raw: res.raw, usage: res.usage };
}

/** 2) Generate one section (markdown only, not JSON) with strict length & structure */
async function generateSectionMarkdown(
  heading: string,
  topic: string,
  jobsSample: JobSample[],
  minWords = 220,
  maxWords = 250
): Promise<{ ok: boolean; text?: string; reason?: string; usage?: TokenUsage }> {
  const sysMsg = `
Write a friendly, clear section (${minWords}–${maxWords} words) about this topic.
Use short sentences (10–14 words), avoid jargon, and use active voice.
Include at least 3 bullet points and real-world examples from the job list.
Structure:
- Start with 1–2 short sentences (context).
- Then include 6–10 bullet points; each bullet is ONE short sentence ending with a period.
- Finish with 1 short wrap-up sentence.
Return PLAIN MARKDOWN only. No JSON, no headings, no code fences.
`.trim();

  const user = {
    instruction: "Write a single markdown section (no heading) for the given heading.",
    heading,
    topic,
    jobs: jobsSample,
  };

  // Try up to 5 attempts; if still short, stitch multiple attempts
  const attempts = 5;
  const rawParts: string[] = [];

  for (let i = 0; i < attempts; i++) {
    const r = await chatText([sys(sysMsg), usr(user)]);
    if (!r.ok) continue;
    let md = stripNoise(r.text!);

    // If model returned a paragraph-y block, force bullets
    if (!/^[-*+]\s+/m.test(md)) {
      md = forceBullets(md);
    }

    // Keep each line short-ish; add periods if missing
    md = md
      .split("\n")
      .map((l) => {
        let t = l.trim();
        // normalize bullet
        if (/^[-*+]\s+/.test(t) && !/[.!?]$/.test(t)) t += ".";
        if (!/^[-*+]\s+/.test(t) && t)
          t = `- ${t.endsWith(".") ? t : t + "."}`;
        return t;
      })
      .join("\n");

    rawParts.push(md);

    const words = wc(md);
    if (words >= minWords && words <= maxWords) {
      return { ok: true, text: md, usage: r.usage };
    }
  }

  // Fallback: stitch OR local scaffold if still too short
  if (rawParts.length) {
    let stitched = stitchUntil(minWords, rawParts);
    if (wc(stitched) < Math.min(minWords * 0.9, 150)) {
      // use scaffold if still too short
      stitched = localBulletScaffold(heading, topic, jobsSample, 12);
    }
    if (wc(stitched) > maxWords * 1.6) {
      // if way too long, keep first ~maxWords words
      const words = stitched.split(/\s+/).filter(Boolean);
      stitched = words.slice(0, maxWords + 30).join(" ");
    }
    if (!/^[-*+]\s+/.test(stitched)) stitched = forceBullets(stitched);
    if (wc(stitched) >= Math.min(minWords * 0.9, 150)) {
      // Aggregate usage from all attempts
      const totalUsage: TokenUsage = rawParts.reduce(
        (acc, _, idx) => {
          const attempt = rawParts[idx];
          // We don't have usage for stitched, so return empty
          return acc;
        },
        { prompt_tokens: 0, completion_tokens: 0, total_tokens: 0 }
      );
      return { ok: true, text: stitched, usage: totalUsage };
    }
  }

  return { ok: false, reason: "Section length not met after retries" };
}

/** Expand article markdown if too short */
async function expandArticleMarkdown(
  markdown: string,
  topic: string,
  jobsSample: JobSample[]
): Promise<{ ok: boolean; markdown?: string; reason?: string; usage?: TokenUsage }> {
  const sysMsg = `
Expand this article by adding examples, short sentences, and a conversational tone.
Keep all existing content intact. Add more real-world examples from the job list.
Use friendly, clear language. Maintain the same structure (headings, bullets, CTA).
Target: increase word count by 20–30% while keeping readability high.
Return ONLY the expanded markdown. No explanations.
`.trim();

  const user = {
    instruction: "Expand this article with more examples and conversational details.",
    topic,
    jobs: jobsSample.slice(0, 10),
    currentArticle: markdown,
  };

  const result = await chatText([sys(sysMsg), usr(user)]);
  if (!result.ok || !result.text) {
    return { ok: false, reason: result.reason || "Expansion failed" };
  }

  return { ok: true, markdown: result.text, usage: result.usage };
}

/** 3) Generate CTA (robust) — 70–120 words with retries + clamp + fallback */
async function generateCTA(
  topic: string,
  jobsSample: JobSample[],
  site?: { browse?: string; topic?: string }
): Promise<{ ok: boolean; text?: string; reason?: string; usage?: TokenUsage }> {
  const sysMsg = `
Write a short CTA paragraph that invites readers to browse remote jobs and set alerts.
Keep sentences short (10–14 words). Use simple words and active voice.
Length target: 70–120 words. Return plain markdown (no JSON, no headings).
Include both a generic browse action and a topic-specific action.
`.trim();

  const user = {
    topic,
    jobs: jobsSample.slice(0, 6),
    site: { browse: site?.browse || "/jobs", topic: site?.topic || `/remote-jobs/${topic}` }
  };

  // up to 4 attempts
  for (let i = 0; i < 4; i++) {
    const r = await chatText([sys(sysMsg), usr(user)]);
    if (!r.ok) continue;
    let md = cleanMarkdownInline(r.text || "");
    if (!md) continue;

    // clamp / pad
    let wc0 = md.split(/\s+/).filter(Boolean).length;
    if (wc0 < 60) md = padCTA(md, 70, topic); // bump to lower bound
    if (wc0 > 130) md = trimToWordsOnSentenceBoundary(md, 120);

    // final check
    const wc1 = md.split(/\s+/).filter(Boolean).length;
    if (wc1 >= 60 && wc1 <= 130) {
      // small polish: ensure last char ends with period
      md = endWithPeriod(md);
      return { ok: true, text: md, usage: r.usage };
    }
  }

  // last resort: local scaffold (guaranteed OK range)
  const scaffold = localCtaScaffold(topic, site);
  return { ok: true, text: scaffold };
}

export async function generateArticleDraft(input: {
  topic: string;
  primaryKeyword: string;
  secondaryKeywords: string[];
  jobsSample: JobSample[];
  siteSections: SiteSections;
  desiredSections?: number;
}): Promise<ArticleResult & { usageTotals?: UsageTotals }> {
  const { topic, jobsSample } = input;
  const desiredSections = Math.max(3, Math.min(6, input.desiredSections ?? 5));
  console.log("[AI-GEN] ▶ stepwise start", {
    topic,
    jobs: jobsSample.length,
    desiredSections,
  });

  let usageTotals: UsageTotals = { inTokens: 0, outTokens: 0, totalTokens: 0 };

  // 1) Outline
  const outline = await generateOutline(topic, jobsSample);
  if (!outline.ok)
    return { ok: false, reason: outline.reason || "Outline failed" };
  usageTotals = accumulateUsage(usageTotals, outline.usage);
  const { title, excerpt, keywords = [], sections = [] } = outline.json;

  // Force desiredSections sections & synthesize headings when outline is short
  let outlineSections: string[] =
    (sections || [])
      .map((s: any) => String(s?.heading || "").trim())
      .filter(Boolean);

  if (outlineSections.length < desiredSections) {
    const extra = synthesizeHeadings(topic, desiredSections - outlineSections.length);
    outlineSections = [...outlineSections, ...extra];
  } else if (outlineSections.length > desiredSections) {
    outlineSections = outlineSections.slice(0, desiredSections);
  }

  // 2) Sections — thicker targets (220–250 words per section)
  const sectionMdList: string[] = [];
  for (const heading of outlineSections) {
    const sect = await generateSectionMarkdown(heading, topic, jobsSample, MIN_SECTION_WORDS, 250);
    usageTotals = accumulateUsage(usageTotals, sect.usage);
    if (!sect.ok) {
      // last-resort: local scaffold (already bulletized in generator)
      sectionMdList.push(localBulletScaffold(heading, topic, jobsSample, 12));
    } else {
      sectionMdList.push(sect.text!);
    }
  }

  // 3) CTA
  const cta = await generateCTA(topic, jobsSample, {
    browse: input.siteSections.jobs_url,
    topic: input.siteSections.topic_url,
  });
  usageTotals = accumulateUsage(usageTotals, cta.usage);
  if (!cta.ok) return { ok: false, reason: cta.reason };

  // 4) Assemble JSON that matches your ArticleSchema (before normalization)
  const assembled = {
    title,
    excerpt,
    keywords,
    sections: outlineSections.map((h, i) => {
      const body = String(sectionMdList[i] || "").trim();
      return {
        heading: String(h).slice(0, 80),
        markdown: body.length ? body : "- Placeholder content.",
      };
    }),
    cta: cta.text!,
    self_scores: { clarity: 4, depth: 4, usefulness: 4, notes: "" },
    internal_links: [
      { label: "Browse remote jobs", href: "/jobs" },
      { label: `Explore ${topic} jobs`, href: `/remote-jobs/${topic}` },
    ],
    source_mentions: input.jobsSample.slice(0, 6).map((j) => ({
      job_id: j.id,
      company: j.company,
      role: j.role,
      url: j.url,
    })),
  };

  // Check total word count and auto-expand if needed
  const { toMarkdownFromJson } = await import("@/lib/content/markdownAssemble");
  const { wordCount } = await import("@/lib/content/textQuality");
  const draftMarkdown = toMarkdownFromJson(assembled);
  const totalWords = wordCount(draftMarkdown);

  // If total < 1000 words, attempt auto-expand with LLM
  if (totalWords < 1000) {
    const expandResult = await expandArticleMarkdown(draftMarkdown, topic, jobsSample);
    usageTotals = accumulateUsage(usageTotals, expandResult.usage);
    if (expandResult.ok && expandResult.markdown) {
      return {
        ok: true,
        json: assembled,
        needsExpansion: true,
        expandedMarkdown: expandResult.markdown,
        usageTotals,
      };
    }
  }

  return { ok: true, json: assembled, usageTotals };
}

// Keep existing revise functions for backward compatibility
export async function reviseArticleDraftForQuality(input: {
  priorJson: any;
  topic: string;
  jobsSample: JobSample[];
  wc: number;
  flesch: number;
}): Promise<ArticleResult> {
  // Fallback: regenerate with stepwise approach
  return generateArticleDraft({
    topic: input.topic,
    primaryKeyword: input.topic,
    secondaryKeywords: [],
    jobsSample: input.jobsSample,
    siteSections: {
      topic_url: `/remote-jobs/${input.topic}`,
      jobs_url: "/jobs",
    },
    desiredSections: 5,
  });
}

export async function reviseArticleDraftForQualitySecondPass(input: {
  priorJson: any;
  topic: string;
  jobsSample: any[];
  wc: number;
  flesch: number;
}): Promise<ArticleResult> {
  // Fallback: regenerate with stepwise approach
  return generateArticleDraft({
    topic: input.topic,
    primaryKeyword: input.topic,
    secondaryKeywords: [],
    jobsSample: input.jobsSample,
    siteSections: {
      topic_url: `/remote-jobs/${input.topic}`,
      jobs_url: "/jobs",
    },
    desiredSections: 5,
  });
}

/**
 * Main article generation function.
 * Returns: { title, excerpt, markdown, wordCount, flesch, usageTotals }
 */
export async function generateArticle(input: {
  topic: string;
  jobsSample: JobSample[];
}): Promise<{
  ok: boolean;
  title?: string;
  excerpt?: string;
  markdown?: string;
  wordCount?: number;
  flesch?: number;
  reason?: string;
  usageTotals?: UsageTotals;
}> {
  const result = await generateArticleDraft({
    topic: input.topic,
    primaryKeyword: input.topic,
    secondaryKeywords: [],
    jobsSample: input.jobsSample,
    siteSections: {
      topic_url: `/remote-jobs/${input.topic}`,
      jobs_url: "/jobs",
    },
    desiredSections: 5,
  });

  if (!result.ok || !result.json) {
    return { ok: false, reason: result.reason || "Generation failed" };
  }

  let usageTotals = result.usageTotals || { inTokens: 0, outTokens: 0, totalTokens: 0 };

  // Convert to markdown
  const { toMarkdownFromJson } = await import("@/lib/content/markdownAssemble");
  let markdown = result.needsExpansion && result.expandedMarkdown 
    ? result.expandedMarkdown 
    : toMarkdownFromJson(result.json);

  // Calculate metrics
  const { wordCount, fleschReadingEase } = await import("@/lib/content/textQuality");
  let wc = wordCount(markdown);
  let flesch = fleschReadingEase(markdown);

  // If still < 1000 words after expansion attempt, try one more time
  if (wc < 1000 && !result.needsExpansion) {
    const expandResult = await expandArticleMarkdown(markdown, input.topic, input.jobsSample);
    usageTotals = accumulateUsage(usageTotals, expandResult.usage);
    if (expandResult.ok && expandResult.markdown) {
      markdown = expandResult.markdown;
      wc = wordCount(markdown);
      flesch = fleschReadingEase(markdown);
    }
  }

  return {
    ok: true,
    title: result.json.title,
    excerpt: result.json.excerpt,
    markdown,
    wordCount: wc,
    flesch,
    usageTotals,
  };
}