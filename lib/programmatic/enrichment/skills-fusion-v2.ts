// lib/programmatic/enrichment/skills-fusion-v2.ts
// Phase 28 – Skills Fusion v2 (bounded LLM + deterministic fallback)

type SkillDataset = {
  core?: string[];
  related?: string[];
};

export async function enrichSkillsFusionV2({
  role,
  skills,
  model,
}: {
  role: string;
  skills: SkillDataset;
  model: any; // LLM caller injected by orchestrator
}) {
  try {
    const diagnostics: string[] = [];

    // -------------------------------------------------
    // 1) Deterministic Core Skills (max 5)
    // -------------------------------------------------
    const coreSkills =
      skills?.core?.slice(0, 5) ??
      ["Communication", "Problem-solving", "Teamwork"]; // fallback

    diagnostics.push(`skills-fusion:core:${coreSkills.length}`);

    // -------------------------------------------------
    // 2) Base paragraph (fallback)
    // -------------------------------------------------
    let baseParagraph = `
This role requires strong capability in ${coreSkills
      .slice(0, 3)
      .join(", ")}. Skill depth will be enhanced as more structured data becomes available.
`.trim();

    // -------------------------------------------------
    // 3) LLM-Enhanced Insight (bounded, safe)
    // -------------------------------------------------
    let llmParagraph = "";

    try {
      // BOUNDARY RULES:
      // - max 80 words
      // - objective tone
      // - no fluff, no hype, no clichés
      // - MUST NOT expand content outside skill context

      const prompt = `
Generate a concise skill insights paragraph for the role "${role}".
Rules:
- Max 80 words.
- Objective, clear tone.
- Focus ONLY on skills relevance in remote work.
- Avoid clichés, general career advice, or marketing tone.
- Use these skills as context: ${coreSkills.join(", ")}.
Output plain text only.
`;

      const llmRes = await model.generateText({
        model: "gpt-4o-mini", // safe + compact
        max_tokens: 120,
        temperature: 0.2,
        messages: [{ role: "user", content: prompt }],
      });

      llmParagraph = llmRes.text().trim();
      diagnostics.push("skills-fusion-v2:llm:ok");
    } catch (err: any) {
      diagnostics.push(`skills-fusion-v2:llm:fallback:${err.message}`);
      llmParagraph = baseParagraph;
    }

    // -------------------------------------------------
    // 4) Final Markdown Block
    // -------------------------------------------------
    const markdown = `
## Skill Insights

${llmParagraph}

**Core skills for this role:** ${coreSkills.join(", ")}.
`.trim();

    diagnostics.push("skills-fusion-v2:complete");

    return {
      markdown,
      diagnostics,
    };
  } catch (err: any) {
    return {
      markdown: "",
      diagnostics: [`skills-fusion-v2:error:${err.message}`],
    };
  }
}

