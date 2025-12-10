// cli/enrich-related-roles.ts
import "./env";
import { ensureRelatedRolesIfNeeded } from "@/lib/programmatic/related/ensure-related-roles";
import { getAllRoleMetas } from "@/lib/programmatic/data/roles-meta";

async function main() {
  const args = process.argv.slice(2);

  // Check for --all flag
  if (args.includes("--all")) {
    console.log("[CLI][ENRICH_RELATED_ROLES] Running for ALL roles...");
    const allMetas = getAllRoleMetas();

    console.log(`[CLI][ENRICH_RELATED_ROLES] Found ${allMetas.length} roles to process`);

    for (const meta of allMetas) {
      try {
        await ensureRelatedRolesIfNeeded(meta.slug);
      } catch (error) {
        console.error(`[CLI][ERROR] Failed to enrich ${meta.slug}:`, error);
      }
    }

    console.log("[CLI][ENRICH_RELATED_ROLES] ✅ Done processing all roles");
  } else if (args.length > 0) {
    // Single slug mode
    const slug = args[0];
    console.log(`[CLI][ENRICH_RELATED_ROLES] Running for single slug: ${slug}`);

    try {
      await ensureRelatedRolesIfNeeded(slug);
      console.log(`[CLI][ENRICH_RELATED_ROLES] ✅ Done for ${slug}`);
    } catch (error) {
      console.error(`[CLI][ERROR] Failed to enrich ${slug}:`, error);
      process.exit(1);
    }
  } else {
    console.log(`
Usage:
  pnpm tsx cli/enrich-related-roles.ts --all           # Process all roles
  pnpm tsx cli/enrich-related-roles.ts <slug>          # Process single role

Examples:
  pnpm tsx cli/enrich-related-roles.ts --all
  pnpm tsx cli/enrich-related-roles.ts software-engineer
    `);
    process.exit(1);
  }
}

main().catch((error) => {
  console.error("[CLI][FATAL]", error);
  process.exit(1);
});
