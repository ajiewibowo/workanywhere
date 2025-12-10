// lib/programmatic/enrichment/generate-hero-copy.ts

import { getRoleInsightsData } from "@/lib/roles/get-role-insights-data";
import { getOpenAIApiKey } from "@/lib/programmatic/ai-enrichment/llm";

const HERO_FALLBACK = "Discover remote opportunities and insights for this role.";
const SUMMARY_FALLBACK = "Build your career with verified remote companies worldwide.";

/**
 * Generate hero copy and summary via LLM for a role slug.
 * Returns hero and summary strings, or fallbacks if LLM unavailable.
 */
export async function generateHeroCopy(slug: string): Promise<{
  hero: string | null;
  summary: string | null;
}> {
  const apiKey = getOpenAIApiKey();

  if (!apiKey) {
    if (process.env.NODE_ENV !== "production") {
      console.warn(
        `[GENERATE_HERO] No OpenAI API key — using fallback for ${slug}`
      );
    }
    return { hero: HERO_FALLBACK, summary: SUMMARY_FALLBACK };
  }

  // Load role insights data
  const insights = await getRoleInsightsData(slug);

  if (!insights) {
    console.warn(`[GENERATE_HERO] No insights found for ${slug}`);
    return { hero: null, summary: null };
  }

  // Build context for LLM
  const { title, salary, keySkills, metrics } = insights;
  const salaryRange =
    salary.low && salary.high
      ? `$${salary.low.toLocaleString()} - $${salary.high.toLocaleString()}`
      : "Competitive";
  const activeRoles = metrics.activeRoles ?? "many";
  const topSkills = keySkills.slice(0, 5).join(", ");

  const prompt = `You are a professional copywriter for a remote job platform.

Role: ${title}
Salary Range: ${salaryRange} USD (global remote)
Active Roles: ${activeRoles} open positions
Top Skills: ${topSkills}
Market Trend: ${metrics.trendLabel ?? "Steady demand"}

Generate TWO pieces of compelling copy:

1. HERO (35-50 words): A compelling, SEO-friendly headline that captures the essence of this role for remote job seekers. Focus on opportunity, growth, and remote lifestyle benefits. Do NOT use quotation marks.

2. SUMMARY (50-70 words): An engaging paragraph that describes what makes this role exciting for remote professionals. Include career growth potential and lifestyle benefits. Do NOT use quotation marks.

Format your response EXACTLY like this:
HERO: [your hero copy here]
SUMMARY: [your summary copy here]

Important: Write in an engaging, professional tone. Avoid clichés. Do NOT wrap text in quotes.`;

  try {
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages: [{ role: "user", content: prompt }],
        max_tokens: 300,
        temperature: 0.8,
      }),
    });

    if (!response.ok) {
      if (process.env.NODE_ENV !== "production") {
        console.error(
          `[GENERATE_HERO] OpenAI API error for ${slug}:`,
          response.status
        );
      }
      return { hero: HERO_FALLBACK, summary: SUMMARY_FALLBACK };
    }

    const json = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };

    const rawContent = json?.choices?.[0]?.message?.content;

    if (!rawContent) {
      console.warn(`[GENERATE_HERO] No content returned for ${slug}`);
      return { hero: HERO_FALLBACK, summary: SUMMARY_FALLBACK };
    }

    // Parse response - extract HERO and SUMMARY sections
    const lines = rawContent.split('\n');
    let hero = HERO_FALLBACK;
    let summary = SUMMARY_FALLBACK;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];

      if (line.startsWith('HERO:')) {
        // Extract hero content (may span multiple lines until SUMMARY)
        let heroText = line.replace('HERO:', '').trim();
        let j = i + 1;
        while (j < lines.length && !lines[j].startsWith('SUMMARY:')) {
          heroText += ' ' + lines[j].trim();
          j++;
        }
        hero = heroText.replace(/^["']|["']$/g, '').trim();
      }

      if (line.startsWith('SUMMARY:')) {
        // Extract summary content (rest of the text)
        let summaryText = line.replace('SUMMARY:', '').trim();
        let j = i + 1;
        while (j < lines.length) {
          summaryText += ' ' + lines[j].trim();
          j++;
        }
        summary = summaryText.replace(/^["']|["']$/g, '').trim();
      }
    }

    console.log(`[GENERATE_HERO] ✓ Generated for ${slug}`);

    return { hero, summary };
  } catch (error) {
    if (process.env.NODE_ENV !== "production") {
      console.error(`[GENERATE_HERO] Error for ${slug}:`, error);
    }
    return { hero: HERO_FALLBACK, summary: SUMMARY_FALLBACK };
  }
}
