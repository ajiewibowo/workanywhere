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
    // ❗ Jika tidak ada data skills → jangan tampilkan block
    if (!skills?.core || skills.core.length === 0) {
      return {
        markdown: "",
        diagnostics: ["skills-fusion-v2:no-skills"],
      };
    }

    const coreSkills = skills.core.slice(0, 5);
    diagnostics.push(`skills-fusion:core:${coreSkills.length}`);

    // -------------------------------------------------
    // 2) LLM-Enhanced Insight (bounded, safe)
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
      // Don't set fallback - let it be empty
    }

    // ❗ Summary hanya muncul jika LLM memberikan output valid
    const summary = llmParagraph && llmParagraph.length > 20
      ? llmParagraph
      : "";

    // ❗ Jika tidak ada summary & tidak ada skills → hide
    if (coreSkills.length === 0 && !summary) {
      return {
        markdown: "",
        diagnostics,
      };
    }

    // -------------------------------------------------
    // 3) Final Markdown Block
    // -------------------------------------------------
    const markdown = `
## Skill Insights

${summary ? summary + "\n" : ""}

${coreSkills.map(s => `• ${s}`).join("\n")}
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

