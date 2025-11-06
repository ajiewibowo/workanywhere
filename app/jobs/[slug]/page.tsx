import { createClient } from "@supabase/supabase-js";
import Link from "next/link";
import { CompanyLogo } from "../../components/company-logo";
import { Card } from "../../components/ui/card";
import { Badge } from "../../components/ui/badge";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabase = createClient(supabaseUrl, supabaseAnonKey);

export default async function JobDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const { data, error } = await supabase
    .from("jobs")
    .select("*, company_id, company_slug, job_summary, job_perks")
    .eq("slug", slug)
    .maybeSingle();

  if (error) {
    console.error(error);
  }

  if (!data) {
    return (
      <main className="min-h-screen bg-background text-foreground flex items-center justify-center">
        <div className="max-w-md px-4 text-center">
          <h1 className="text-2xl font-semibold mb-2">Job not found</h1>
          <p className="text-muted-foreground text-sm">
            The job you're looking for may have expired or been removed.
          </p>
          <Link
            href="/"
            className="mt-4 inline-block text-xs text-primary hover:text-primary/80 transition-colors"
          >
            ← Back to jobs
          </Link>
        </div>
      </main>
    );
  }

  const job = data as any;

  // Fetch company if company_id or company_slug exists
  let company = null;
  if (job.company_id) {
    const { data: companyData } = await supabase
      .from("companies")
      .select("id, name, slug, domain, description, remote_policy, industry, team_size, headquarters")
      .eq("id", job.company_id)
      .maybeSingle();
    
    company = companyData;
  } else if (job.company_slug) {
    const { data: companyData, error: companyError } = await supabase
      .from("companies")
      .select("id, name, slug, domain, description, remote_policy, industry, team_size, headquarters")
      .eq("slug", job.company_slug)
      .maybeSingle();
    
    if (!companyError) {
      company = companyData;
    }
  }

  function getRemotePolicyVariant(remotePolicy: string | null): "success" | "info" | "warning" {
    if (!remotePolicy) return "info";
    const policy = remotePolicy.toUpperCase();
    if (policy === "FULLY REMOTE") return "success";
    if (policy === "REMOTE-FRIENDLY") return "info";
    if (policy === "HYBRID") return "warning";
    return "info";
  }

  // Format posted date
  const postedDate = job.posted_at ? new Date(job.posted_at) : null;
  const formattedPostedAt = postedDate
    ? postedDate.toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      })
    : null;

  // Share URLs
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://workanywhere.pro";
  const jobUrl = `${baseUrl}/jobs/${job.slug}`;
  const shareText = `${job.title} at ${company?.name || job.company || "Remote company"}`;

  const twitterShare = `https://twitter.com/intent/tweet?url=${encodeURIComponent(
    jobUrl
  )}&text=${encodeURIComponent(shareText)}`;

  const linkedinShare = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(
    jobUrl
  )}`;

  return (
    <main className="min-h-screen bg-background text-foreground">
      <div className="max-w-5xl mx-auto px-4 py-8">
        <Link
          href="/"
          className="text-xs text-muted-foreground hover:text-foreground transition-colors"
        >
          ← Back to jobs
        </Link>

        <div className="mt-4 lg:grid lg:grid-cols-[minmax(0,2fr)_minmax(280px,1fr)] lg:gap-8">
          {/* Main column */}
          <div>
            {/* Header */}
            <div className="mb-4">
              <h1 className="text-2xl md:text-3xl font-semibold text-foreground">
                {job.title}
              </h1>
              <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                {company ? (
                  <Link
                    href={`/companies/${company.slug}`}
                    className="font-medium hover:underline text-foreground"
                  >
                    {company.name}
                  </Link>
                ) : (
                  <span className="font-medium text-foreground">
                    {job.company || "Unknown company"}
                  </span>
                )}
                {job.location && <span>• {job.location}</span>}
                {job.employment_type && <span>• {job.employment_type}</span>}
                {job.category && <span>• {job.category}</span>}
              </div>
            </div>

            {/* Role Summary */}
            {job.job_summary && (
              <section className="mt-6 border-t border-border pt-4">
                <h2 className="text-lg font-semibold mb-2 text-foreground">
                  Role Summary
                </h2>
                <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-line">
                  {job.job_summary}
                </p>
              </section>
            )}

            {/* Benefits & Culture */}
            {job.job_perks && (
              <section className="mt-4 border-t border-border pt-4">
                <h2 className="text-lg font-semibold mb-2 text-foreground">
                  Benefits &amp; Culture for this Role
                </h2>
                <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-line">
                  {job.job_perks}
                </p>
              </section>
            )}

            {/* Company */}
            {company && (
              <section className="mt-6 border-t border-border pt-6">
                <h2 className="text-lg font-semibold mb-3 text-foreground">
                  Company
                </h2>
                <Card className="p-6 rounded-2xl border border-border bg-card/60 hover:shadow-md transition-all">
                  <div className="flex items-start gap-4 mb-4">
                    <CompanyLogo name={company.name} domain={company.domain} size="small" />
                    <div className="flex-1 min-w-0">
                      <h3 className="text-lg font-medium text-foreground mb-2">
                        {company.name}
                      </h3>
                      {company.description && (
                        <p className="text-sm text-muted-foreground line-clamp-2">
                          {company.description}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Badges */}
                  <div className="flex flex-wrap gap-2 mb-4">
                    {company.industry && (
                      <Badge variant="outline">{company.industry}</Badge>
                    )}
                    {company.team_size && (
                      <Badge variant="outline">{company.team_size}</Badge>
                    )}
                    {company.headquarters && (
                      <Badge variant="outline">{company.headquarters}</Badge>
                    )}
                    {company.remote_policy && (
                      <Badge variant={getRemotePolicyVariant(company.remote_policy)}>
                        {company.remote_policy}
                      </Badge>
                    )}
                  </div>

                  <Link
                    href={`/companies/${company.slug}`}
                    className="inline-flex text-sm font-medium text-primary hover:text-primary/80 hover:underline transition-colors"
                  >
                    View company profile →
                  </Link>
                </Card>
              </section>
            )}

            {/* Full Description */}
            {job.description && (
              <section className="mt-6 border-t border-border pt-4">
                <h2 className="text-lg font-semibold mb-2 text-foreground">
                  Full Job Description
                </h2>
                <div className="prose prose-invert max-w-none text-sm leading-relaxed whitespace-pre-line text-muted-foreground">
                  {job.description}
                </div>
              </section>
            )}
          </div>

          {/* Sidebar */}
          <aside className="mt-8 lg:mt-0">
            <div className="border border-border rounded-xl p-4 bg-card/60 backdrop-blur">
              {/* Company block */}
              {company && (
                <Card className="p-6 rounded-2xl border border-border bg-card/60 mb-4">
                  <div className="flex items-start gap-3 mb-3">
                    <CompanyLogo 
                      name={company.name} 
                      domain={company.domain ?? null}
                      size="small" 
                    />
                    <div className="flex-1 min-w-0">
                      <h3 className="text-lg font-medium text-foreground mb-1">
                        {company.name}
                      </h3>
                      {company.description && (
                        <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                          {company.description}
                        </p>
                      )}
                    </div>
                  </div>
                  
                  {/* Badges */}
                  <div className="flex flex-wrap gap-2 mb-3">
                    {company.industry && (
                      <Badge variant="outline" className="text-xs">{company.industry}</Badge>
                    )}
                    {company.team_size && (
                      <Badge variant="outline" className="text-xs">{company.team_size}</Badge>
                    )}
                    {company.headquarters && (
                      <Badge variant="outline" className="text-xs">{company.headquarters}</Badge>
                    )}
                    {company.remote_policy && (
                      <Badge variant={getRemotePolicyVariant(company.remote_policy)} className="text-xs">
                        {company.remote_policy}
                      </Badge>
                    )}
                  </div>

                  <Link
                    href={`/companies/${company.slug}`}
                    className="inline-flex text-xs font-medium text-primary hover:text-primary/80 hover:underline transition-colors"
                  >
                    View company profile →
                  </Link>
                </Card>
              )}
              
              {!company && (
                <div className="mb-4">
                  <div className="font-medium text-foreground">
                    {job.company || "Unknown company"}
                  </div>
                </div>
              )}

              {/* Job meta block */}
              <div className="border-t border-border pt-3 mt-3 space-y-2 text-xs text-muted-foreground">
                <div className="font-semibold text-foreground text-sm mb-1">
                  About the job
                </div>
                {formattedPostedAt && (
                  <div className="flex justify-between">
                    <span>Posted on</span>
                    <span>{formattedPostedAt}</span>
                  </div>
                )}
                {job.employment_type && (
                  <div className="flex justify-between">
                    <span>Job type</span>
                    <span className="capitalize">{job.employment_type}</span>
                  </div>
                )}
                {job.category && (
                  <div className="flex justify-between">
                    <span>Category</span>
                    <span>{job.category}</span>
                  </div>
                )}
                {job.location && (
                  <div className="flex justify-between">
                    <span>Location</span>
                    <span>{job.location}</span>
                  </div>
                )}
              </div>

              {/* Benefits snippet */}
              {job.job_perks && (
                <div className="border-t border-border pt-3 mt-3 text-xs text-muted-foreground">
                  <div className="font-semibold text-foreground text-sm mb-1">
                    Benefits
                  </div>
                  <p className="leading-relaxed line-clamp-4">
                    {job.job_perks}
                  </p>
                </div>
              )}

              {/* Apply button */}
              {job.apply_url && (
                <a
                  href={job.apply_url}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-4 inline-flex w-full items-center justify-center rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition shadow-sm hover:shadow-md"
                >
                  Apply on original site
                </a>
              )}

              {/* Share this job */}
              <div className="mt-4 border-t border-border pt-3">
                <div className="text-xs font-semibold text-foreground mb-2">
                  Share this job
                </div>
                <div className="flex gap-3 text-xs">
                  <a
                    href={linkedinShare}
                    target="_blank"
                    rel="noreferrer"
                    className="text-primary hover:underline"
                  >
                    LinkedIn
                  </a>
                  <a
                    href={twitterShare}
                    target="_blank"
                    rel="noreferrer"
                    className="text-primary hover:underline"
                  >
                    X / Twitter
                  </a>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}

