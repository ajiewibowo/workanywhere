import { Card, CardHeader, CardTitle, CardContent } from "@/app/components/ui/card";
import { Button } from "@/app/components/ui/button";
import { getCentroidMetadata } from "@/lib/sandbox/programmatic/centroid-cache";
import { resolveProgrammaticRole } from "@/lib/programmatic/entity-resolver";
import type { ProgrammaticRoleSlug } from "@/lib/programmatic/types";
import { recomputeCentroidAction } from "./actions";
import { CentroidListClient } from "./centroid-list-client";

/**
 * Get all programmatic role slugs
 */
const ALL_ROLES: ProgrammaticRoleSlug[] = [
  "data-entry",
  "virtual-assistant",
  "customer-support",
  "software-engineer",
  "product-manager",
  "sales-representative",
  "marketing-specialist",
  "social-media-manager",
  "copywriter",
  "customer-success-manager",
];

/**
 * Admin page for managing role centroids
 * Shows status and allows recomputing centroids
 */
export default async function CentroidsAdminPage() {
  // Fetch metadata for all roles
  const rolesWithMetadata = await Promise.all(
    ALL_ROLES.map(async (roleSlug) => {
      const roleConfig = resolveProgrammaticRole(roleSlug);
      const metadata = await getCentroidMetadata(roleSlug);
      
      return {
        slug: roleSlug,
        label: roleConfig?.label || roleSlug,
        exists: metadata?.exists || false,
        updated_at: metadata?.updated_at,
      };
    })
  );

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold mb-6">Role Centroids Management</h1>
        <p className="text-muted-foreground mb-8">
          Manage hybrid centroids for programmatic roles. Centroids are used to improve semantic ranking.
        </p>

        <Card>
          <CardHeader>
            <CardTitle>Role Centroids Status</CardTitle>
          </CardHeader>
          <CardContent>
            <CentroidListClient initialRoles={rolesWithMetadata} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

