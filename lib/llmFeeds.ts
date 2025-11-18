import { getAllDefinitions } from "@/data/definitions";
import { allGuides } from "@/data/guides";
import { getSupabaseAdmin } from "@/lib/supabase-client";

export type LlmFeedHealth = {
  definitionsCount: number;
  remoteCompaniesCount: number;
  guidesCount: number;
  generatedAtUtc: string; // ISO string
  status: "healthy" | "degraded";
};

export async function getLlmFeedHealth(): Promise<LlmFeedHealth> {
  const generatedAtUtc = new Date().toISOString();

  // Definitions
  const definitions = getAllDefinitions();
  const definitionsCount = definitions.length ?? 0;

  // Companies: reuse logic similar to /llm/top-remote-companies,
  // but just get count.
  const supabase = getSupabaseAdmin();
  const { count: companiesCountRaw, error } = await supabase
    .from("company_insights")
    .select("company_id", { count: "exact", head: true })
    .gt("total_open_positions", 0);

  const remoteCompaniesCount = companiesCountRaw ?? 0;

  // Guides: get count from allGuides
  const guidesCount = allGuides.length ?? 0;

  // Health rule:
  // - healthy if all three > 0
  const status: "healthy" | "degraded" =
    definitionsCount > 0 && remoteCompaniesCount > 0 && guidesCount > 0
      ? "healthy"
      : "degraded";

  return {
    definitionsCount,
    remoteCompaniesCount,
    guidesCount,
    generatedAtUtc,
    status,
  };
}

