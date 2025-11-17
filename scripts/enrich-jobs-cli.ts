// scripts/enrich-jobs-cli.ts
// Generic CLI untuk enrichment jobs dari berbagai source
// Usage: tsx scripts/enrich-jobs-cli.ts [--source=ashby] [--batchSize=50] [--budgetMs=240000] [--logPrefix="[enrich-cli]"]

import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });
import { runEnrichJobsLoop, type EnrichJobsLoopOptions } from "./enrich-jobs";
import { logEnrichSummaryToDiscord } from "@/lib/discord-logger";

const DEFAULT_SOURCES = [
  "ashby",
  "greenhouse",
  "jobicy",
  "remotive",
  "remoteok",
  "wwr",
] as const;

/**
 * Parse CLI arguments manually (tanpa library tambahan)
 */
function parseArgs(): {
  sources: string[];
  batchSize: number;
  budgetMs: number;
  logPrefix: string;
} {
  const args = process.argv.slice(2);

  let sources: string[] = [];
  let batchSize = 50;
  let budgetMs = 240_000; // default 4 menit
  let logPrefix = "[enrich-cli]";

  for (const arg of args) {
    if (arg.startsWith("--source=")) {
      const value = arg.split("=")[1];
      if (value) {
        // Support multiple sources: --source=ashby,greenhouse
        sources = value.split(",").map((s) => s.trim()).filter(Boolean);
      }
    } else if (arg.startsWith("--batchSize=")) {
      const value = parseInt(arg.split("=")[1], 10);
      if (!isNaN(value) && value > 0) {
        batchSize = value;
      }
    } else if (arg.startsWith("--budgetMs=")) {
      const value = parseInt(arg.split("=")[1], 10);
      if (!isNaN(value) && value > 0) {
        budgetMs = value;
      }
    } else if (arg.startsWith("--logPrefix=")) {
      const value = arg.split("=")[1];
      if (value) {
        // Remove quotes if present
        logPrefix = value.replace(/^["']|["']$/g, "");
      }
    }
  }

  // Jika --source tidak diisi, gunakan default sources
  if (sources.length === 0) {
    sources = [...DEFAULT_SOURCES];
  }

  return { sources, batchSize, budgetMs, logPrefix };
}

async function main() {
  const { sources, batchSize, budgetMs, logPrefix } = parseArgs();

  console.log(`${logPrefix} Starting enrichment CLI`);
  console.log(`${logPrefix} Sources: ${sources.join(", ")}`);
  console.log(`${logPrefix} Batch size: ${batchSize}`);
  console.log(`${logPrefix} Budget: ${budgetMs}ms (${Math.round(budgetMs / 1000)}s)`);
  console.log(`${logPrefix} Processing ${sources.length} source(s) sequentially\n`);

  let grandProcessed = 0;
  let grandSuccess = 0;
  let grandFailed = 0;

  // Process each source sequentially
  for (const source of sources) {
    console.log(`${logPrefix} ──────────────────────────────────────`);
    console.log(`${logPrefix} ▶ Processing source: ${source}`);
    console.log(`${logPrefix} ──────────────────────────────────────`);

    const sourceStart = Date.now();
    let overallProcessed = 0;
    let overallSuccess = 0;
    let overallFailed = 0;
    let iteration = 0;

    // Loop untuk source ini sampai doneAll atau time budget habis
    while (true) {
      iteration++;
      console.log(
        `${logPrefix} ▶ source=${source} iteration=${iteration} starting...`
      );

      const result = await runEnrichJobsLoop({
        source: [source],
        batchSize,
        budgetMs,
        logPrefix: `${logPrefix} [${source}]`,
      });

      overallProcessed += result.totalProcessed;
      overallSuccess += result.totalSuccess;
      overallFailed += result.totalFailed;

      console.log(
        `${logPrefix} ⏱ source=${source} iteration=${iteration} ` +
          `processed=${result.totalProcessed} success=${result.totalSuccess} failed=${result.totalFailed} ` +
          `doneAll=${result.doneAll} hitTimeBudget=${result.hitTimeBudget}`
      );

      if (result.doneAll) {
        const durationMs = Date.now() - sourceStart;
        console.log(
          `${logPrefix} ✅ DONE source=${source} ` +
            `processed=${overallProcessed} success=${overallSuccess} failed=${overallFailed}`
        );

        // Send summary to Discord
        try {
          await logEnrichSummaryToDiscord({
            mode: "cli",
            source,
            totalProcessed: overallProcessed,
            totalSuccess: overallSuccess,
            totalFailed: overallFailed,
            durationMs,
          });
        } catch (err) {
          console.error(
            `${logPrefix} [${source}] Failed to send Discord log`,
            err
          );
        }
        break;
      }

      if (!result.hitTimeBudget) {
        // Means loop finished early for some other reason; aman untuk break
        const durationMs = Date.now() - sourceStart;
        console.log(
          `${logPrefix} ⚠️ Stopping source=${source} because hitTimeBudget=false & doneAll=false`
        );

        // Send summary to Discord even if stopped early
        try {
          await logEnrichSummaryToDiscord({
            mode: "cli",
            source,
            totalProcessed: overallProcessed,
            totalSuccess: overallSuccess,
            totalFailed: overallFailed,
            durationMs,
          });
        } catch (err) {
          console.error(
            `${logPrefix} [${source}] Failed to send Discord log`,
            err
          );
        }
        break;
      }

      // else → hitTimeBudget = true tapi masih ada data → lanjut while lagi
      // (tapi ini jarang terjadi karena runEnrichJobsLoop sudah handle internal loop)
      // Untuk safety, kita break juga kalau sudah beberapa iteration
      if (iteration >= 100) {
        const durationMs = Date.now() - sourceStart;
        console.log(
          `${logPrefix} ⚠️ Stopping source=${source} after ${iteration} iterations (safety limit)`
        );

        // Send summary to Discord when hitting safety limit
        try {
          await logEnrichSummaryToDiscord({
            mode: "cli",
            source,
            totalProcessed: overallProcessed,
            totalSuccess: overallSuccess,
            totalFailed: overallFailed,
            durationMs,
          });
        } catch (err) {
          console.error(
            `${logPrefix} [${source}] Failed to send Discord log`,
            err
          );
        }
        break;
      }
    }

    // Accumulate untuk grand total
    grandProcessed += overallProcessed;
    grandSuccess += overallSuccess;
    grandFailed += overallFailed;

    console.log(`${logPrefix} ──────────────────────────────────────\n`);
  }

  // Final summary
  console.log(`${logPrefix} ──────────────────────────────────────`);
  console.log(
    `${logPrefix} 🎉 ALL SOURCES DONE totalProcessed=${grandProcessed} totalSuccess=${grandSuccess} totalFailed=${grandFailed}`
  );
  console.log(`${logPrefix} ──────────────────────────────────────`);
}

main().catch((err) => {
  console.error("[enrich-cli] ❌ Unhandled error:", err);
  process.exit(1);
});

