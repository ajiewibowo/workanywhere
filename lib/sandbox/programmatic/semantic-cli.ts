// lib/sandbox/programmatic/semantic-cli.ts

/**
 * Semantic CLI Sandbox
 *
 * Cara pakai (contoh):
 *  - pnpm tsx lib/sandbox/programmatic/semantic-cli.ts --slug frontend-developer
 *  - pnpm tsx lib/sandbox/programmatic/semantic-cli.ts --slugs frontend-developer,backend-developer
 *  - pnpm tsx lib/sandbox/programmatic/semantic-cli.ts --all
 *  - Tambahkan --force untuk overwrite
 *  - Tambahkan --enrich untuk menandai semantic sebagai "llm-generated"
 */

import { generateRoleSemantic, generateSemanticBatch } from "@/lib/programmatic/semantic/role-semantic-generator";
import { getSemanticStatusForRoles } from "@/lib/programmatic/semantic/role-semantic-store";

interface CliOptions {
  slug?: string;
  slugs?: string[];
  all?: boolean;
  force?: boolean;
  enrich?: boolean;
}

function parseArgs(argv: string[]): CliOptions {
  const opts: CliOptions = {};

  for (const arg of argv) {
    if (arg === "--all") {
      opts.all = true;
    } else if (arg === "--force") {
      opts.force = true;
    } else if (arg === "--enrich") {
      opts.enrich = true;
    } else if (arg.startsWith("--slug=")) {
      opts.slug = arg.replace("--slug=", "").trim();
    } else if (arg === "--slug") {
      // next arg will be slug, handled below
      // noop here
    }
  }

  // second pass untuk arg dengan value terpisah (misal: --slug frontend-developer)
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];

    if (arg === "--slug" && i + 1 < argv.length) {
      opts.slug = argv[i + 1].trim();
    }

    if (arg === "--slugs" && i + 1 < argv.length) {
      opts.slugs = argv[i + 1]
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
    } else if (arg.startsWith("--slugs=")) {
      opts.slugs = arg
        .replace("--slugs=", "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
    }
  }

  return opts;
}

function printUsage() {
  console.log(`
Semantic CLI Sandbox

Usage:
  pnpm tsx lib/sandbox/programmatic/semantic-cli.ts --slug frontend-developer
  pnpm tsx lib/sandbox/programmatic/semantic-cli.ts --slugs frontend-developer,backend-developer
  pnpm tsx lib/sandbox/programmatic/semantic-cli.ts --all

Flags:
  --slug <slug>         Generate semantic for a single role
  --slugs a,b,c         Generate semantic for a list of roles
  --all                 Generate semantic for ALL roles in RoleFactory
  --force               Overwrite existing semantic if already present
  --enrich              Mark semantic as "llm-generated" (for future enrichment)
`);
}

async function main() {
  const argv = process.argv.slice(2);
  const opts = parseArgs(argv);

  if (!opts.slug && !opts.slugs && !opts.all) {
    printUsage();
    process.exit(0);
  }

  const force = Boolean(opts.force);
  const enrich = Boolean(opts.enrich);

  if (opts.slug) {
    console.log(
      `[SemanticCLI] Generating semantic for single role: "${opts.slug}" (force=${force}, enrich=${enrich})`,
    );
    const result = await generateRoleSemantic(opts.slug, { force, enrich });

    if (!result) {
      console.error(
        `[SemanticCLI] Failed to generate semantic: role "${opts.slug}" not found in RoleFactory.`,
      );
      process.exit(1);
    }

    console.log(
      `[SemanticCLI] Done. slug=${result.slug}, source=${result.meta.source}, confidence=${result.meta.confidence}`,
    );
  } else {
    console.log(
      `[SemanticCLI] Batch generation starting (all=${Boolean(
        opts.all,
      )}, slugs=${opts.slugs?.length ?? 0}, force=${force}, enrich=${enrich})`,
    );

    const batchResult = await generateSemanticBatch({
      all: opts.all,
      slugs: opts.slugs,
      force,
      enrich,
    });

    console.log("\n[SemanticCLI] Batch summary:");
    console.log("  processed:", batchResult.processed.length);
    console.log("  skipped  :", batchResult.skipped.length);
    console.log("  failed   :", batchResult.failed.length);

    if (batchResult.failed.length > 0) {
      console.log("\nFailed roles:");
      for (const f of batchResult.failed) {
        console.log(`  - ${f.slug}: ${f.reason}`);
      }
    }
  }

  // After any generation, show short status overview
  console.log("\n[SemanticCLI] Current semantic status (sample):");
  const statuses = getSemanticStatusForRoles();
  const sample = statuses.slice(0, 10);

  for (const stat of sample) {
    console.log(
      `  - ${stat.slug}: hasSemantic=${stat.hasSemantic ? "yes" : "no"}${
        stat.lastUpdated ? `, lastUpdated=${stat.lastUpdated}` : ""
      }`,
    );
  }
}

main().catch((err) => {
  console.error("[SemanticCLI] Unexpected error:", err);
  process.exit(1);
});
