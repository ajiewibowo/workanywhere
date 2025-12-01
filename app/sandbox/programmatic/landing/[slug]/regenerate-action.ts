"use server";

import { revalidatePath } from "next/cache";
import { listLandingPages } from "@/lib/sandbox/programmatic/landing/loader";
import { getOrGenerateLandingContent } from "@/lib/programmatic/landing/content-service";

/**
 * Server action to regenerate landing content
 */
export async function regenerateLandingContentAction(
  slug: string
): Promise<{ success: boolean; error?: string }> {
  try {
    // Validate slug exists
    const allLandings = listLandingPages();
    const def = allLandings.find((item) => item.slug === slug);

    if (!def) {
      return { success: false, error: `Invalid slug: ${slug}` };
    }

    // Regenerate content
    await getOrGenerateLandingContent(def, {
      mode: "force-regenerate",
      reason: "manual",
    });

    // Revalidate the page
    revalidatePath(`/sandbox/programmatic/landing/${slug}`);

    return { success: true };
  } catch (error) {
    console.error(
      `[REGENERATE-ACTION] Error regenerating content for slug "${slug}":`,
      error
    );
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error occurred",
    };
  }
}

