import { NextResponse } from "next/server";
import { getRelatedRolesForSlug } from "@/lib/programmatic/role-linking/role-linking";

/**
 * API endpoint for getting related roles
 * GET /api/programmatic/roles/[slug]/related
 * 
 * Returns top 3-5 related roles based on Knowledge Graph v1 combinedScore
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;

    if (!slug || typeof slug !== "string") {
      return NextResponse.json(
        { error: "Invalid slug parameter" },
        { status: 400 }
      );
    }

    // Get related roles (limit 5 as per PRD)
    const related = await getRelatedRolesForSlug(slug, 5);

    return NextResponse.json({
      slug,
      related,
    });
  } catch (error) {
    console.error("[API] Error fetching related roles:", error);
    
    // Return empty array on error (graceful degradation)
    const { slug } = await params;
    return NextResponse.json({
      slug: slug || "unknown",
      related: [],
    });
  }
}

