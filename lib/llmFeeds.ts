import { getAllDefinitions } from "@/data/definitions";
import { getSupabaseAdmin } from "@/lib/supabase-client";

export type LlmFeedHealth = {
  definitionsCount: number;
  companiesCount: number;
  generatedAt: string; // ISO string
  status: "healthy" | "degraded";
};

export async function getLlmFeedHealth(): Promise<LlmFeedHealth> {
  const generatedAt = new Date().toISOString();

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

  const companiesCount = companiesCountRaw ?? 0;

  // Simple health rule:
  // - healthy if both > 0
  const status: "healthy" | "degraded" =
    definitionsCount > 0 && companiesCount > 0 ? "healthy" : "degraded";

  return {
    definitionsCount,
    companiesCount,
    generatedAt,
    status,
  };
}

