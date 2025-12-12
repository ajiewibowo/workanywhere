import { NextResponse, type NextRequest } from "next/server";
import { getRoleInsightsData } from "@/lib/programmatic/data/getRoleInsightsData";
import { getCanonicalRoleMetadata } from "@/lib/programmatic/role/canonicalRoleRegistry";

export async function GET(
  _req: NextRequest,
  ctx: { params: Promise<{ slug: string }> }
) {
  const { slug } = await ctx.params;

  const canonical = getCanonicalRoleMetadata(slug);
  const insights = await getRoleInsightsData(slug);

  return NextResponse.json({
    slug,
    canonical,
    enriched: {
      overview: insights.overview,
      skills: insights.skills,
      salary: insights.salary,
      quickfacts: insights.quickfacts,
      signals: insights.signals,
    },
    validation: insights.validation,
  });
}
