import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import { JobList } from "@/app/components/job-list";
import {
  getSkillPageBySlug,
  getAllSkillPageSlugs,
  type SkillPageConfig,
} from "@/lib/config/skill-pages";
import { getJobs, PAGE_SIZE } from "@/lib/jobs";

export async function generateStaticParams() {
  const slugs = getAllSkillPageSlugs();
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const config = getSkillPageBySlug(slug);

  if (!config) {
    return {
      title: "Page Not Found",
    };
  }

  return {
    title: config.title,
    description: config.description,
  };
}

export default async function RemoteJobsBySlugPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const config = getSkillPageBySlug(slug);

  if (!config) {
    notFound();
  }

  // Fetch jobs based on the config filter
  const searchQuery =
    config.filter.type === "q" ? config.filter.value : undefined;
  const skill = config.filter.type === "skill" ? config.filter.value : undefined;

  const { jobs, count } = await getJobs({
    searchQuery,
    skill,
    page: 1,
  });

  return (
    <main className="mx-auto max-w-5xl px-4 py-10 space-y-6">
      <header className="space-y-3">
        <h1 className="text-2xl font-semibold tracking-tight">
          {config.title}
        </h1>
        <p className="text-sm text-muted-foreground">{config.intro}</p>
      </header>

      {/* Filter indicator */}
      {config.filter.type === "skill" && (
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground">Filtering by skill:</span>
          <span className="px-2 py-1 text-xs rounded-full bg-muted text-foreground font-medium">
            {config.filter.value}
          </span>
        </div>
      )}

      {/* Jobs List */}
      {jobs.length === 0 ? (
        <div className="mt-8 rounded-lg border border-border bg-muted/60 p-12 text-center">
          <p className="text-lg text-muted-foreground">
            {config.filter.type === "q"
              ? `No jobs found for "${config.filter.value}". Try browsing other categories.`
              : `No jobs found for skill "${config.filter.value}".`}
          </p>
          <Link
            href="/"
            className="mt-4 inline-block text-sm text-emerald-500 hover:underline"
          >
            Browse all remote jobs
          </Link>
        </div>
      ) : (
        <>
          <section>
            <JobList jobs={jobs} />
          </section>

          {/* Show count if there are more jobs */}
          {count > PAGE_SIZE && (
            <div className="pt-4 border-t border-border">
              <p className="text-sm text-muted-foreground text-center">
                Showing {PAGE_SIZE} of {count} jobs.{" "}
                <Link href="/" className="text-emerald-500 hover:underline">
                  View all remote jobs
                </Link>
              </p>
            </div>
          )}
        </>
      )}
    </main>
  );
}

