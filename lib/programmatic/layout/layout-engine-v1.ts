/**
 * Layout Engine v1
 *
 * Tujuan:
 * - Baca sinyal sederhana dari evaluator (flags, score)
 * - Hasilkan struktur layout deterministik untuk role page
 * - Belum ada integrasi ke orchestrator (Phase 26 yang urus)
 *
 * NOTE:
 * - Pure functions only
 * - Tidak ada akses DB / IO
 * - Aman dipanggil dari server-only context
 */

// Minimal shape evaluator yang kita butuh (supaya gak tight-coupling ke file lain)
export type LayoutEvaluationLike = {
  overall_score?: number;
  clarity_score?: number;
  structure_score?: number;
  factual_depth_score?: number;
  seo_score?: number;
  alignment_score?: number;
  flags?: string[];
  reasons?: string[];
};

export type LayoutBlockType =
  | "overview"
  | "key_insights"
  | "responsibilities"
  | "skills"
  | "faq"
  | "extra";

export type LayoutBlock = {
  id: string;
  type: LayoutBlockType;
  title: string;
  description?: string;
  // apakah block ini wajib muncul di layout final
  required: boolean;
  // urutan relatif (semakin kecil semakin di atas)
  order: number;
  // catatan kenapa block ini ada / diubah
  reasons?: string[];
};

export type LayoutEngineInput = {
  slug: string;
  evaluation?: LayoutEvaluationLike | null;
};

export type LayoutEngineDiagnostics = {
  flags: string[];
  missingSections: string[];
  rulesTriggered: string[];
  overallScore?: number;
};

export type LayoutEngineOutput = {
  slug: string;
  blocks: LayoutBlock[];
  diagnostics: LayoutEngineDiagnostics;
};

// ---------------------------------------------------------
// ROLE CLUSTER MAP
// ---------------------------------------------------------

const ROLE_CLUSTERS: Record<string, string> = {
  // Engineering / Technical
  "software-engineer": "engineering",
  "frontend-developer": "engineering",
  "backend-developer": "engineering",
  "fullstack-engineer": "engineering",
  "mobile-developer": "engineering",
  "devops-engineer": "engineering",
  "qa-engineer": "engineering",
  "data-engineer": "engineering",

  // Data
  "data-analyst": "data",
  "data-scientist": "data",

  // Product
  "product-manager": "product",
  "project-manager": "product",
  "business-analyst": "product",

  // Design / Creative
  "ui-ux-designer": "design",
  "graphic-designer": "design",
  "content-writer": "design",

  // Marketing / Growth
  "marketing-manager": "marketing",
  "seo-specialist": "marketing",

  // Sales
  "sales-representative": "sales",

  // Support
  "customer-support-specialist": "support",

  // HR
  "hr-manager": "hr",
};

function getCluster(slug: string): string {
  return ROLE_CLUSTERS[slug] ?? "generic";
}

// ---------------------------------------------------------
// PUBLIC API
// ---------------------------------------------------------

/**
 * generateLayoutV1
 *
 * Engine utama yang akan dipakai Phase 25–26.
 * V1 masih sederhana: selalu meng-output blok dasar,
 * lalu menyesuaikan sedikit berdasarkan evaluation flags.
 */
export function generateLayoutV1(
  input: LayoutEngineInput
): LayoutEngineOutput {
  const evaluation = input.evaluation ?? {};
  const flags = evaluation.flags ?? [];

  const rulesTriggered: string[] = [];
  const missingSections: string[] = [];

  const blocks: LayoutBlock[] = [];

  // -------------------------------------------------------
  // BASE LAYOUT (SELALU ADA)
  // -------------------------------------------------------

  // Overview block
  blocks.push({
    id: "overview",
    type: "overview",
    title: "Role Overview",
    description:
      "High-level summary of what this role does and why it matters for remote teams.",
    required: true,
    order: 10,
    reasons: [],
  });

  // Key Insights / FactBlock v2 placeholder
  blocks.push({
    id: "key-insights",
    type: "key_insights",
    title: "Key Insights for This Role",
    description:
      "Market demand, salary range (if available), growth trend, and remote requirements.",
    required: true,
    order: 20,
    reasons: [],
  });

  // Responsibilities block
  blocks.push({
    id: "responsibilities",
    type: "responsibilities",
    title: "Key Responsibilities",
    description:
      "Core responsibilities and day-to-day work an ideal candidate will handle.",
    required: true,
    order: 30,
    reasons: [],
  });

  // Skills block (masih generic, nanti Phase 27 di-deep)
  blocks.push({
    id: "skills",
    type: "skills",
    title: "Skills & Tools",
    description:
      "Core skills, technologies, and soft skills commonly required for this role.",
    required: true,
    order: 40,
    reasons: [],
  });

  // FAQ block
  blocks.push({
    id: "faq",
    type: "faq",
    title: "FAQ for Remote Candidates",
    description:
      "Common questions about hiring process, time zones, contract type, and collaboration style.",
    required: false,
    order: 90,
    reasons: [],
  });

  // -------------------------------------------------------
  // SIMPLE FLAG-BASED RULES (V1)
  // -------------------------------------------------------

  // Contoh flag yang masuk dari Evaluator v2:
  // - "missing_overview"
  // - "missing_key_insights"
  // - "missing_responsibilities"
  // - "missing_skills"
  // - "excessive_growth"

  if (hasFlag(flags, "missing_overview")) {
    rulesTriggered.push("add_overview_emphasis");
    missingSections.push("overview");

    // Tambah alasan ke overview block
    addReasonToBlock(blocks, "overview", "Evaluator flagged: missing_overview");
  }

  if (hasFlag(flags, "missing_key_insights")) {
    rulesTriggered.push("enforce_key_insights");
    missingSections.push("key_insights");

    addReasonToBlock(
      blocks,
      "key-insights",
      "Evaluator flagged: missing_key_insights"
    );
  }

  if (hasFlag(flags, "missing_responsibilities")) {
    rulesTriggered.push("enforce_responsibilities");
    missingSections.push("responsibilities");

    addReasonToBlock(
      blocks,
      "responsibilities",
      "Evaluator flagged: missing_responsibilities"
    );
  }

  if (hasFlag(flags, "missing_skills")) {
    rulesTriggered.push("enforce_skills");
    missingSections.push("skills");

    addReasonToBlock(
      blocks,
      "skills",
      "Evaluator flagged: missing_skills"
    );
  }

  if (hasFlag(flags, "excessive_growth")) {
    rulesTriggered.push("growth_warning");

    // Opsional: tambahkan block ekstra di bawah FAQ untuk "Concise Summary"
    blocks.push({
      id: "concise-summary",
      type: "extra",
      title: "Concise Summary",
      description:
        "Short, non-repetitive summary to counterbalance excessive growth in the main content.",
      required: false,
      order: 80,
      reasons: ["Evaluator flagged: excessive_growth"],
    });
  }

  // -------------------------------------------------------
  // CLUSTER-BASED RULES (V1)
  // -------------------------------------------------------

  const cluster = getCluster(input.slug);

  switch (cluster) {
    case "engineering":
      blocks.push({
        id: "engineering-stack",
        type: "extra",
        title: "Technical Stack & Environment",
        description:
          "Common tools, frameworks, and development workflows used in remote engineering teams.",
        required: false,
        order: 50,
        reasons: ["cluster=engineering"],
      });
      rulesTriggered.push("cluster_engineering_stack");
      break;

    case "data":
      blocks.push({
        id: "data-tooling",
        type: "extra",
        title: "Data Tooling & Analysis Methods",
        description:
          "Overview of analytics tools, database systems, experiment frameworks, and modeling workflows.",
        required: false,
        order: 50,
        reasons: ["cluster=data"],
      });
      rulesTriggered.push("cluster_data_tooling");
      break;

    case "product":
      blocks.push({
        id: "product-metrics",
        type: "extra",
        title: "Product Metrics & Impact Areas",
        description:
          "Common KPIs and decision-making frameworks used by product teams in remote-first companies.",
        required: false,
        order: 50,
        reasons: ["cluster=product"],
      });
      rulesTriggered.push("cluster_product_metrics");
      break;

    case "design":
      blocks.push({
        id: "design-portfolio",
        type: "extra",
        title: "Portfolio Expectations",
        description:
          "What companies look for in design portfolios, case studies, collaboration style, and design systems.",
        required: false,
        order: 50,
        reasons: ["cluster=design"],
      });
      rulesTriggered.push("cluster_design_portfolio");
      break;

    case "marketing":
      blocks.push({
        id: "marketing-growth",
        type: "extra",
        title: "Growth Strategy & Acquisition Channels",
        description:
          "How remote marketing teams drive acquisition, content engine, SEO, email, and paid channels.",
        required: false,
        order: 50,
        reasons: ["cluster=marketing"],
      });
      rulesTriggered.push("cluster_marketing_growth");
      break;

    case "sales":
      blocks.push({
        id: "sales-playbook",
        type: "extra",
        title: "Sales Playbook & Remote Pipeline",
        description:
          "Qualification frameworks, CRM workflows, and async communication norms in remote sales teams.",
        required: false,
        order: 50,
        reasons: ["cluster=sales"],
      });
      rulesTriggered.push("cluster_sales_playbook");
      break;

    case "support":
      blocks.push({
        id: "support-readiness",
        type: "extra",
        title: "Support Scenarios & Customer Experience",
        description:
          "Ticket triage, async support flow, and empathy-driven communication standards.",
        required: false,
        order: 50,
        reasons: ["cluster=support"],
      });
      rulesTriggered.push("cluster_support_readiness");
      break;

    case "hr":
      blocks.push({
        id: "hr-compliance",
        type: "extra",
        title: "HR Compliance & Global Hiring",
        description:
          "Common HR compliance concerns, hiring workflows, culture building, and remote onboarding.",
        required: false,
        order: 50,
        reasons: ["cluster=hr"],
      });
      rulesTriggered.push("cluster_hr_compliance");
      break;

    default:
      // generic cluster → no extra block
      rulesTriggered.push("cluster_generic_noop");
      break;
  }

  // Sort by order untuk memastikan deterministic
  blocks.sort((a, b) => a.order - b.order);

  const diagnostics: LayoutEngineDiagnostics = {
    flags,
    missingSections,
    rulesTriggered,
    overallScore: evaluation.overall_score,
  };

  return {
    slug: input.slug,
    blocks,
    diagnostics,
  };
}

// ---------------------------------------------------------
// HELPER FUNCTIONS
// ---------------------------------------------------------

function hasFlag(flags: string[], target: string): boolean {
  return flags.includes(target);
}

function addReasonToBlock(
  blocks: LayoutBlock[],
  blockId: string,
  reason: string
): void {
  const block = blocks.find((b) => b.id === blockId);
  if (!block) return;

  if (!block.reasons) {
    block.reasons = [];
  }
  block.reasons.push(reason);
}

/**
 * Utility kecil untuk debug manual di sandbox / Node REPL.
 * Tidak dipakai di runtime production, hanya bantu QA.
 */
export function debugLayoutEngineV1(
  slug: string,
  evaluation?: LayoutEvaluationLike
): LayoutEngineOutput {
  return generateLayoutV1({ slug, evaluation });
}

