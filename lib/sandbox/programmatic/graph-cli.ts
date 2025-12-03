// lib/sandbox/programmatic/graph-cli.ts

/**
 * Knowledge Graph v2 — CLI Sandbox
 *
 * Cara pakai:
 *  - pnpm tsx lib/sandbox/programmatic/graph-cli.ts --all
 *  - pnpm tsx lib/sandbox/programmatic/graph-cli.ts --slug frontend-developer
 *  - pnpm tsx lib/sandbox/programmatic/graph-cli.ts --status
 *  - pnpm tsx lib/sandbox/programmatic/graph-cli.ts --related frontend-developer
 */

import { buildRoleGraph, buildGraphForRole, getRelatedRoles } from "@/lib/programmatic/graph/role-graph-builder";
import { getGraphStatus } from "@/lib/programmatic/graph/role-graph-store";

interface CliOptions {
  all?: boolean;
  slug?: string;
  status?: boolean;
  relatedSlug?: string;
  verbose?: boolean;
}

function parseArgs(argv: string[]): CliOptions {
  const opts: CliOptions = {};

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];

    if (arg === "--all") {
      opts.all = true;
    } else if (arg === "--status") {
      opts.status = true;
    } else if (arg === "--verbose") {
      opts.verbose = true;
    } else if (arg === "--slug" && i + 1 < argv.length) {
      opts.slug = argv[i + 1].trim();
    } else if (arg.startsWith("--slug=")) {
      opts.slug = arg.replace("--slug=", "").trim();
    } else if (arg === "--related" && i + 1 < argv.length) {
      opts.relatedSlug = argv[i + 1].trim();
    } else if (arg.startsWith("--related=")) {
      opts.relatedSlug = arg.replace("--related=", "").trim();
    }
  }

  return opts;
}

function printUsage() {
  console.log(`
Knowledge Graph CLI Sandbox

Usage:
  # Build full graph untuk semua roles
  pnpm tsx lib/sandbox/programmatic/graph-cli.ts --all

  # Build / rebuild 1 role saja
  pnpm tsx lib/sandbox/programmatic/graph-cli.ts --slug frontend-developer

  # Lihat status graph (berapa role sudah punya related)
  pnpm tsx lib/sandbox/programmatic/graph-cli.ts --status

  # Lihat related roles untuk 1 slug
  pnpm tsx lib/sandbox/programmatic/graph-cli.ts --related frontend-developer

Flags:
  --all              Build full graph (semua roles di RoleFactory)
  --slug <slug>      Build graph node untuk 1 slug
  --status           Tampilkan ringkasan status graph
  --related <slug>   Tampilkan related roles untuk 1 slug
  --verbose          Tambah output detail
`);
}

async function main() {
  const argv = process.argv.slice(2);
  const opts = parseArgs(argv);

  if (!opts.all && !opts.slug && !opts.status && !opts.relatedSlug) {
    printUsage();
    process.exit(0);
  }

  if (opts.all) {
    console.log("[GraphCLI] Building full role graph for all roles...");
    const graph = await buildRoleGraph({});
    console.log(
      `[GraphCLI] Done. nodes=${Object.keys(graph).length}`,
    );
  }

  if (opts.slug) {
    console.log(
      `[GraphCLI] Building graph node for slug="${opts.slug}"...`,
    );
    const node = await buildGraphForRole(opts.slug);

    if (!node) {
      console.error(
        `[GraphCLI] Failed: slug "${opts.slug}" tidak ditemukan di RoleFactory.`,
      );
    } else {
      console.log(
        `[GraphCLI] Done. slug=${node.slug}, related=${node.related.length}`,
      );
      if (opts.verbose) {
        console.log(
          node.related.map((r) => `  - ${r.slug} (score=${r.score.toFixed(3)})`).join("\n"),
        );
      }
    }
  }

  if (opts.status) {
    console.log("[GraphCLI] Graph status:");
    const statuses = getGraphStatus();

    const total = statuses.length;
    const okCount = statuses.filter((s) => s.ok).length;
    const zeroRelated = statuses.filter((s) => s.relatedCount === 0);

    console.log(
      `  roles total : ${total}\n  ok (>=3)    : ${okCount}\n  missing     : ${zeroRelated.length}`,
    );

    if (zeroRelated.length > 0 && opts.verbose) {
      console.log("\nRoles tanpa related (sample):");
      for (const s of zeroRelated.slice(0, 10)) {
        console.log(`  - ${s.slug} (relatedCount=${s.relatedCount})`);
      }
    }
  }

  if (opts.relatedSlug) {
    console.log(
      `[GraphCLI] Related roles for "${opts.relatedSlug}" (top 8):`,
    );
    const related = getRelatedRoles(opts.relatedSlug, 8);

    if (!related.length) {
      console.log("  (no related roles found)");
    } else {
      for (const r of related) {
        console.log(
          `  - ${r.slug} (score=${r.score.toFixed(3)})`,
        );
      }
    }
  }
}

main().catch((err) => {
  console.error("[GraphCLI] Unexpected error:", err);
  process.exit(1);
});
