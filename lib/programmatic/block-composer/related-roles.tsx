import Link from "next/link";
import { getRelatedRolesForSlug } from "../role-linking/role-linking";
import { Card, CardContent } from "@/app/components/ui/card";
import { getRolePath } from "../entity-resolver";

interface RelatedRolesProps {
  slug: string;
}

/**
 * RelatedRoles component for role landing pages
 * Displays 3-5 related roles based on Knowledge Graph v1
 */
export async function RelatedRoles({ slug }: RelatedRolesProps) {
  const related = await getRelatedRolesForSlug(slug, 5);

  // Don't render if no related roles found
  if (related.length === 0) {
    return null;
  }

  return (
    <section className="mt-12 mb-8">
      <h2 className="text-2xl font-semibold mb-6">
        🔥 Explore related remote roles
      </h2>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {related.map((role) => (
          <Link
            key={role.slug}
            href={getRolePath(role.slug)}
            className="block"
          >
            <Card className="h-full hover:shadow-md transition-shadow">
              <CardContent className="p-4">
                <h3 className="font-semibold text-lg mb-2">{role.title}</h3>
                <p className="text-sm text-muted-foreground">
                  Browse remote {role.title.toLowerCase()} opportunities
                </p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </section>
  );
}

