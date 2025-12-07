// lib/programmatic/enrichment/facts-v3.ts
// Phase 28 – Facts Enrichment v3 (deterministic, safe, idempotent)

type FactsDataset = {
  salary?: {
    min?: number;
    median?: number;
    max?: number;
    currency?: string;
  };
  demandYoY?: number; // percentage
  hiringVelocity?: string; // "high" | "medium" | "low"
  techStacks?: string[];
};

export async function enrichFactsV3({
  role,
  dataset,
}: {
  role: string;
  dataset: FactsDataset;
}) {
  try {
    const diagnostics: string[] = [];

    // ------- Salary Processing -------
    const salary = dataset.salary;
    let salaryLine = "- Salary range data unavailable.";

    if (salary && salary.min && salary.max) {
      const currency = salary.currency || "USD";
      salaryLine = `- Typical salary ranges between **${currency} ${salary.min.toLocaleString()} – ${salary.max.toLocaleString()}**.`;
      diagnostics.push("facts-v3:salary:ok");
    } else {
      diagnostics.push("facts-v3:salary:fallback");
    }

    // ------- Demand YoY -------
    let demandLine = "- Remote demand trend unavailable.";
    if (typeof dataset.demandYoY === "number") {
      demandLine = `- Remote demand for this role grew by **${dataset.demandYoY}% YoY**.`;
      diagnostics.push("facts-v3:demand:ok");
    } else {
      diagnostics.push("facts-v3:demand:fallback");
    }

    // ------- Hiring Velocity -------
    let hiringLine = "- Hiring velocity data unavailable.";
    if (dataset.hiringVelocity) {
      const hv = dataset.hiringVelocity;
      hiringLine = `- Hiring velocity for this role is **${hv}** in most remote teams.`;
      diagnostics.push("facts-v3:velocity:ok");
    } else {
      diagnostics.push("facts-v3:velocity:fallback");
    }

    // ------- Tech Stacks (deterministic list) -------
    let techLine = "- Typical tech stacks unavailable.";
    if (dataset.techStacks && dataset.techStacks.length > 0) {
      const joined = dataset.techStacks.slice(0, 8).join(", ");
      techLine = `- Common tech stacks/tools for this role include: **${joined}**.`;
      diagnostics.push("facts-v3:tech:ok");
    } else {
      diagnostics.push("facts-v3:tech:fallback");
    }

    // ------- Final Markdown -------
    const markdown = `
## Market Facts

${demandLine}
${salaryLine}
${hiringLine}
${techLine}

`.trim();

    diagnostics.push("facts-v3:complete");

    return {
      markdown,
      diagnostics,
    };
  } catch (err: any) {
    return {
      markdown: "",
      diagnostics: [`facts-v3:error:${err.message}`],
    };
  }
}

