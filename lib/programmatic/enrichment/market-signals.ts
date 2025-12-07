// lib/programmatic/enrichment/market-signals.ts
// Phase 28 – Market Signals (LLM compact insight, ≤120 words)

export async function enrichMarketSignals({
  role,
  model,
}: {
  role: string;
  model: any;
}) {
  try {
    const diagnostics: string[] = [];

    let llmOutput = "";

    try {
      // RULES:
      // - Max 120 words
      // - objective tone
      // - avoid hype, clichés
      // - must relate to hiring patterns & remote demand
      // - MUST NOT fabricate numbers if not provided

      const prompt = `
Write a concise "Market Signals" section for the role "${role}".
Rules:
- Max 120 words.
- Objective, analytical tone.
- Mention: general hiring patterns, remote demand trends, industry variance.
- NO fabricated metrics or specific numbers.
- NO clichés, NO marketing language.
- Output plain text only.
`;

      const llmRes = await model.generateText({
        model: "gpt-4o-mini",
        temperature: 0.25,
        max_tokens: 180,
        messages: [{ role: "user", content: prompt }],
      });

      llmOutput = llmRes.text().trim();
      diagnostics.push("market-signals:llm:ok");
    } catch (err: any) {
      diagnostics.push(`market-signals:llm:fallback:${err.message}`);

      llmOutput = `
Hiring for this role shows steady activity across remote-friendly teams. 
Demand is influenced by team structure, product maturity, and engineering velocity. 
Different industries adopt this role at varying speeds, but overall remote adoption remains strong.
      `.trim();
    }

    const markdown = `
## Market Signals

${llmOutput}
`.trim();

    diagnostics.push("market-signals:complete");

    return {
      markdown,
      diagnostics,
    };
  } catch (err: any) {
    return {
      markdown: "",
      diagnostics: [`market-signals:error:${err.message}`],
    };
  }
}

