import Link from "next/link";
import { ProgrammaticRoleConfig, ProgrammaticJobItem } from "../types";
import { Card, CardContent, CardHeader, CardTitle } from "@/app/components/ui/card";
import { Button } from "@/app/components/ui/button";
import { getRelatedRolesForSlug } from "../role-linking/role-linking";

interface LiveJobsBlockProps {
  role: ProgrammaticRoleConfig;
  jobs: ProgrammaticJobItem[];
}

/**
 * LiveJobsBlock component for RoleTemplate
 * Displays job listings or empty state with related roles from Knowledge Graph
 * Part of Phase 4 Experience Layer v1
 */
export async function LiveJobsBlock({ role, jobs }: LiveJobsBlockProps) {
  const hasJobs = jobs.length > 0;

  // Fetch related roles only when there are no jobs (for empty state)
  let relatedRoles: Array<{ slug: string; title: string }> = [];
  if (!hasJobs) {
    try {
      const related = await getRelatedRolesForSlug(role.slug, 5);
      relatedRoles = related.map((r) => ({
        slug: r.slug,
        title: r.title,
      }));
    } catch (error) {
      // Silent fallback: if KG fails, empty state still renders without related roles
      // No need to log or throw - graceful degradation
      relatedRoles = [];
    }
  }

  return (
    <section className="mb-8">
      <h2 className="text-2xl font-semibold mb-6">
        {hasJobs
          ? `🔥 Remote ${role.label} jobs hiring now`
          : `Remote ${role.label} jobs`}
      </h2>

      {hasJobs ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {jobs.map((job) => (
            <Card key={job.id} className="flex flex-col">
              <CardHeader>
                <CardTitle className="text-lg">{job.title}</CardTitle>
                <p className="text-sm text-muted-foreground font-medium">
                  {job.company}
                </p>
              </CardHeader>
              <CardContent className="flex-1 flex flex-col">
                <div className="space-y-2 mb-4">
                  <p className="text-sm text-muted-foreground">
                    📍 {job.location}
                  </p>
                  {job.salary && (
                    <p className="text-sm text-muted-foreground">
                      💰 {job.salary}
                    </p>
                  )}
                  {job.isRemote && (
                    <p className="text-sm text-green-600 dark:text-green-400">
                      ✓ Remote
                    </p>
                  )}
                </div>
                <Link href={job.url} className="mt-auto">
                  <Button className="w-full">View Job</Button>
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="border-dashed">
          <CardContent className="p-8 text-center">
            <h3 className="text-lg font-semibold mb-2 text-muted-foreground">
              No active remote {role.label.toLowerCase()} jobs right now
            </h3>
            <p className="text-sm text-muted-foreground mb-4">
              We're constantly updating our job listings. Check back soon for
              new remote {role.label.toLowerCase()} opportunities.
            </p>
            <p className="text-xs text-muted-foreground mb-4">
              Tip: Explore related remote roles to discover similar opportunities.
            </p>

            {relatedRoles.length > 0 && (
              <div className="mt-4 text-left border-t border-gray-200 dark:border-gray-700 pt-4">
                <p className="text-xs font-medium text-muted-foreground mb-2">
                  Explore related roles:
                </p>
                <ul className="space-y-1 text-xs">
                  {relatedRoles.map((related) => (
                    <li key={related.slug}>
                      <Link
                        href={`/remote-jobs/${related.slug}`}
                        className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 underline"
                      >
                        Remote {related.title} jobs
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </section>
  );
}

