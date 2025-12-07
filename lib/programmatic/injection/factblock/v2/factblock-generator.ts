/**
 * FactBlock v2 — Deterministic Knowledge Injection Engine
 * Phase 23 — STEP 1: Skeleton Generator
 *
 * PURE FUNCTION — NO LLM, NO NETWORK
 */

export type FactBlockData = {
  role: string;
  demand: string;
  salary: { min: number | null; max: number | null };
  growth: number | null;
  topSkills: string[];
  requirements: string[];
};

export type FactBlockResult = {
  markdown: string;
  diagnostics: {
    role: string;
    demandSource: string;
    salarySource: string;
    skillSource: string;
    growthSource: string;
    missingData: string[];
  };
};

/**
 * Placeholder dataset loaders (STEP 1)
 * STEP 2 akan menghubungkan ini ke dataset internal.
 */
function loadSalary(roleSlug: string) {
  return { min: null, max: null, _source: "not-implemented" };
}

function loadDemand(roleSlug: string) {
  return { value: "Medium", _source: "default" };
}

function loadGrowth(roleSlug: string) {
  return { value: null, _source: "not-implemented" };
}

function loadTopSkills(roleSlug: string) {
  return { list: [], _source: "not-implemented" };
}

function loadRequirements(roleSlug: string) {
  return ["Async communication", "Timezone overlap", "Clear documentation"];
}

/**
 * Markdown template (deterministic)
 */
function renderMarkdown(data: FactBlockData): string {
  return `
## Key Insights for ${data.role}

- **Demand Level:** ${data.demand}
- **Salary Range (Global):** ${
    data.salary.min && data.salary.max
      ? `$${data.salary.min.toLocaleString()} – $${data.salary.max.toLocaleString()}`
      : "Data not available"
  }
- **Market Growth:** ${
    data.growth !== null ? `+${data.growth}% YoY` : "Data not available"
  }
- **Top Skills in Demand:** ${
    data.topSkills.length > 0 ? data.topSkills.join(" • ") : "N/A"
  }
- **Common Remote Requirements:** ${data.requirements.join(" • ")}

`.trim();
}

/**
 * MAIN GENERATOR (STEP 1)
 */
export function generateFactBlockV2(roleSlug: string): FactBlockResult {
  const salary = loadSalary(roleSlug);
  const demand = loadDemand(roleSlug);
  const growth = loadGrowth(roleSlug);
  const skills = loadTopSkills(roleSlug);
  const requirements = loadRequirements(roleSlug);

  const missingData: string[] = [];
  if (!salary.min || !salary.max) missingData.push("salary");
  if (skills.list.length === 0) missingData.push("skills");
  if (growth.value === null) missingData.push("growth");

  const data: FactBlockData = {
    role: roleSlug,
    demand: demand.value,
    salary: { min: salary.min, max: salary.max },
    growth: growth.value,
    topSkills: skills.list,
    requirements
  };

  return {
    markdown: renderMarkdown(data),
    diagnostics: {
      role: roleSlug,
      demandSource: demand._source,
      salarySource: salary._source,
      skillSource: skills._source,
      growthSource: growth._source,
      missingData
    }
  };
}

