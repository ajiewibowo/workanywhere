// lib/programmatic/data/prewarm-runner.ts
// MODE: SERVER-ONLY
// Prewarm Runner v2 - Safe, throttled page prewarming for ISR cache

/**
 * Prewarms a single role page by fetching it with a safe user agent.
 * This triggers ISR cache generation and ensures pages load instantly.
 *
 * @param slug - Role slug to prewarm
 * @returns Promise<boolean> - true if successful, false otherwise
 */
export async function prewarmRolePage(slug: string): Promise<boolean> {
  const url = `https://workanywhere.pro/remote-jobs/${slug}`;

  try {
    const res = await fetch(url, {
      headers: {
        "User-Agent": "WA-Pro-PrewarmBot/2.0",
        Accept: "text/html",
      },
      // Don't cache the prewarm request itself
      cache: "no-store",
    });

    if (res.ok) {
      console.log("[PREWARM_V2][SUCCESS]", slug, res.status);
      return true;
    } else {
      console.warn("[PREWARM_V2][FAILED]", slug, res.status);
      return false;
    }
  } catch (error) {
    console.error("[PREWARM_V2][ERROR]", slug, error);
    return false;
  }
}

/**
 * Prewarms multiple role pages with safe throttling.
 * Recommended timing: 250-350ms between requests to avoid overwhelming the server.
 *
 * @param slugs - Array of role slugs to prewarm
 * @param delayMs - Delay between requests in milliseconds (default: 300ms)
 * @returns Promise<{ success: number; failed: number }>
 */
export async function runPrewarm(
  slugs: string[],
  delayMs: number = 300
): Promise<{ success: number; failed: number }> {
  console.log("[PREWARM_V2] Starting prewarm for", slugs.length, "pages");

  let success = 0;
  let failed = 0;

  for (const slug of slugs) {
    const result = await prewarmRolePage(slug);

    if (result) {
      success++;
    } else {
      failed++;
    }

    // Throttle to prevent overwhelming the server
    await new Promise((resolve) => setTimeout(resolve, delayMs));
  }

  console.log("[PREWARM_V2] Complete:", { success, failed, total: slugs.length });

  return { success, failed };
}

/**
 * Batch prewarm runner with progress reporting.
 * Splits large batches into chunks for better monitoring.
 *
 * @param slugs - Array of role slugs to prewarm
 * @param batchSize - Number of pages per batch (default: 10)
 * @param delayMs - Delay between requests (default: 300ms)
 */
export async function runPrewarmBatch(
  slugs: string[],
  batchSize: number = 10,
  delayMs: number = 300
) {
  console.log("[PREWARM_V2][BATCH] Starting batch prewarm");
  console.log("[PREWARM_V2][BATCH] Total pages:", slugs.length);
  console.log("[PREWARM_V2][BATCH] Batch size:", batchSize);

  let totalSuccess = 0;
  let totalFailed = 0;

  for (let i = 0; i < slugs.length; i += batchSize) {
    const batch = slugs.slice(i, i + batchSize);
    const batchNum = Math.floor(i / batchSize) + 1;
    const totalBatches = Math.ceil(slugs.length / batchSize);

    console.log(
      `[PREWARM_V2][BATCH] Processing batch ${batchNum}/${totalBatches}`
    );

    const { success, failed } = await runPrewarm(batch, delayMs);

    totalSuccess += success;
    totalFailed += failed;

    console.log(
      `[PREWARM_V2][BATCH] Batch ${batchNum} complete:`,
      { success, failed }
    );
  }

  console.log("[PREWARM_V2][BATCH] All batches complete:", {
    totalSuccess,
    totalFailed,
    total: slugs.length,
  });

  return { totalSuccess, totalFailed };
}
