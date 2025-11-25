import Link from "next/link";
import { Card, CardContent } from "@/app/components/ui/card";
import { CompanyLogo } from "@/app/components/company-logo";

export type PeopleAlsoViewedCompany = {
  slug: string;
  name: string;
  description: string;
  logoUrl?: string | null;
  domain?: string | null;
  openRolesLabel?: string;
};

export function PeopleAlsoViewedCompanies({
  companies,
  title = "People also viewed",
  subtitle,
}: {
  companies: PeopleAlsoViewedCompany[];
  title?: string;
  subtitle?: string;
}) {
  if (!companies.length) return null;

  return (
    <section aria-labelledby="people-also-viewed-heading" className="mt-12 not-prose [&_a]:!no-underline [&_a]:!decoration-transparent">
      <div className="mb-4 h-px bg-border/40" />
      <h2 id="people-also-viewed-heading" className="text-lg font-semibold text-foreground">
        {title}
      </h2>
      {subtitle && (
        <p className="mt-1 text-sm text-muted-foreground">
          {subtitle}
        </p>
      )}
      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {companies.map((company) => (
          <Link
            key={company.slug}
            href={`/companies/${company.slug}`}
            className="group no-underline hover:no-underline"
          >
            <Card className="h-full rounded-xl border-0 bg-muted/40 transition hover:bg-muted/60 hover:shadow-md">
              <CardContent className="flex items-start gap-3 px-4 py-5">
                <CompanyLogo
                  name={company.name}
                  logoUrl={company.logoUrl}
                  domain={company.domain}
                  size="small"
                />
                <div className="flex-1 space-y-1">
                  <h3 className="text-sm font-semibold leading-snug line-clamp-1 group-hover:underline">
                    {company.name}
                  </h3>
                  {company.description && (
                    <p className="text-[11px] text-muted-foreground line-clamp-2">
                      {company.description}
                    </p>
                  )}
                  {company.openRolesLabel && (
                    <p className="text-[11px] font-medium text-emerald-400">
                      {company.openRolesLabel}
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </section>
  );
}
