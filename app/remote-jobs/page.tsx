import type { Metadata } from "next";
import Link from "next/link";

export const dynamic = "force-static";

const REMOTE_JOB_CATEGORIES = [
  {
    slug: "engineering",
    label: "Engineering",
    description: "Remote engineering roles including backend, frontend, and fullstack.",
  },
  {
    slug: "customer-support",
    label: "Customer Support",
    description: "Remote customer support and help desk roles.",
  },
  {
    slug: "product",
    label: "Product",
    description: "Remote product manager and product owner roles.",
  },
  {
    slug: "marketing",
    label: "Marketing",
    description: "Remote marketing, growth, and performance roles.",
  },
  {
    slug: "design",
    label: "Design",
    description: "Remote product design, UI/UX, and visual design roles.",
  },
  {
    slug: "sales",
    label: "Sales",
    description: "Remote SDR, AE, and sales representative roles.",
  },
];

const POPULAR_ROLES = [
  {
    slug: "software-engineer",
    label: "Software Engineer",
    description: "Programmatic landing page for remote software engineer jobs.",
  },
  {
    slug: "customer-support",
    label: "Customer Support",
    description: "Programmatic landing page for remote customer support jobs.",
  },
];

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: "Remote jobs by category – WorkAnywhere.pro",
    description:
      "Browse curated remote jobs by category on WorkAnywhere.pro, including engineering, customer support, marketing, and more.",
    alternates: {
      canonical: "https://www.workanywhere.pro/remote-jobs",
    },
  };
}

export default async function RemoteJobsIndexPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 md:py-12">
      {/* Hero Section */}
      <section className="mb-12 text-center">
        <h1 className="text-3xl font-bold tracking-tight text-foreground md:text-4xl">
          Remote Jobs Hub
        </h1>
        <p className="mt-4 text-base text-muted-foreground md:text-lg">
          Browse remote jobs by category and discover popular roles from verified companies worldwide.
        </p>
      </section>

      {/* Top Remote Categories */}
      <section className="mb-16">
        <h2 className="mb-2 text-2xl font-semibold tracking-tight text-foreground">
          Top Remote Categories
        </h2>
        <p className="mb-6 text-sm text-muted-foreground">
          Explore curated remote job listings organized by category.
        </p>
        <div className="grid gap-4 grid-cols-2 sm:grid-cols-3 lg:grid-cols-3">
          {REMOTE_JOB_CATEGORIES.map((category) => (
            <Link
              key={category.slug}
              href={`/remote-jobs/${category.slug}`}
              className="group flex flex-col rounded-xl border border-border bg-muted/40 p-4 transition hover:-translate-y-0.5 hover:bg-muted"
            >
              <div className="font-medium text-foreground group-hover:text-primary">
                {category.label}
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                {category.description}
              </p>
            </Link>
          ))}
        </div>
      </section>

      {/* Popular Remote Roles */}
      <section>
        <h2 className="mb-2 text-2xl font-semibold tracking-tight text-foreground">
          Popular Remote Roles
        </h2>
        <p className="mb-6 text-sm text-muted-foreground">
          Discover programmatic role pages with curated job listings.
        </p>
        <div className="grid gap-4 md:grid-cols-2">
          {POPULAR_ROLES.map((role) => (
            <Link
              key={role.slug}
              href={`/remote-jobs/${role.slug}`}
              className="group rounded-lg border bg-card p-5 transition hover:bg-accent/40"
            >
              <h3 className="mb-2 text-lg font-semibold text-foreground group-hover:text-primary group-hover:underline">
                {role.label}
              </h3>
              <p className="text-sm text-muted-foreground">
                {role.description}
              </p>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}

