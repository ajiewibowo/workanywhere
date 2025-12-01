import { NextRequest, NextResponse } from "next/server";
import { listLandingPages } from "@/lib/sandbox/programmatic/landing/loader";
import { getOrGenerateLandingContent } from "@/lib/programmatic/landing/content-service";

interface RouteParams {
  params: Promise<{ slug: string }>;
}

/**
 * POST /sandbox/programmatic/landing/api/regenerate/[slug]
 * 
 * Regenerates landing page content using force-regenerate mode.
 * Sandbox-only endpoint (no auth required).
 */
export async function POST(
  request: NextRequest,
  { params }: RouteParams
): Promise<NextResponse> {
  const { slug } = await params;

  try {
    // Validate slug exists
    const allLandings = listLandingPages();
    const def = allLandings.find((item) => item.slug === slug);

    if (!def) {
      return NextResponse.json(
        { error: `Invalid slug: ${slug}` },
        { status: 400 }
      );
    }

    // Regenerate content
    const content = await getOrGenerateLandingContent(def, {
      mode: "force-regenerate",
      reason: "manual",
    });

    // Return success response
    return NextResponse.json({
      ok: true,
      regeneratedAt: content.generatedAt,
      tier: content.tier,
      qualityScore: content.qualityScore,
    });
  } catch (error) {
    console.error(`[REGENERATE-API] Error regenerating content for slug "${slug}":`, error);
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Unknown error occurred",
      },
      { status: 500 }
    );
  }
}

