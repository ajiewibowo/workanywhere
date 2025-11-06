import { createClient } from '@supabase/supabase-js';
import Link from 'next/link';
import { CompanyLogo } from '../../components/company-logo';

interface Company {
  id: string;
  name: string;
  slug: string;
  website_url: string | null;
  careers_url: string | null;
  logo_url: string | null;
  description: string | null;
  remote_policy: string | null;
  industry: string | null;
  headquarters: string | null;
  team_size: string | null;
  founded_year: number | null;
  linkedin_url: string | null;
  culture: string | null;
  company_values: string | null;
  benefits: string | null;
  created_at: string;
}

interface Job {
  id: string;
  title: string;
  location: string;
  slug: string | null;
  posted_at: string;
}

async function getCompanyBySlug(slug: string): Promise<Company | null> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    console.warn('Supabase environment variables not set');
    return null;
  }

  try {
    const supabase = createClient(supabaseUrl, supabaseAnonKey);
    
    const { data, error } = await supabase
      .from('companies')
      .select(`
        id,
        name,
        slug,
        domain,
        description,
        website_url,
        careers_url,
        remote_policy,
        industry,
        headquarters,
        team_size,
        founded_year,
        linkedin_url,
        culture,
        company_values,
        benefits
      `)
      .eq('slug', slug)
      .maybeSingle();

    if (error) {
      console.error('Error fetching company:', error);
      return null;
    }

    return data;
  } catch (error) {
    console.error('Error fetching company:', error);
    return null;
  }
}

async function getJobsByCompanySlug(companySlug: string): Promise<Job[]> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    console.warn('Supabase environment variables not set');
    return [];
  }

  try {
    const supabase = createClient(supabaseUrl, supabaseAnonKey);
    
    const { data, error } = await supabase
      .from('jobs')
      .select('id, title, location, slug, posted_at')
      .eq('company_slug', companySlug)
      .order('posted_at', { ascending: false })
      .limit(50);

    if (error) {
      console.error('Error fetching jobs:', error);
      return [];
    }

    return data || [];
  } catch (error) {
    console.error('Error fetching jobs:', error);
    return [];
  }
}

export default async function CompanyDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const company = await getCompanyBySlug(slug);

  if (!company) {
    return (
      <main className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center">
        <div className="max-w-md px-4 text-center">
          <h1 className="text-2xl font-semibold mb-2">Company not found</h1>
          <p className="text-slate-400 text-sm">
            The company you're looking for may not exist or has been removed.
          </p>
          <div className="mt-6 flex gap-4 justify-center">
            <Link
              href="/companies"
              className="text-xs text-emerald-400 hover:text-emerald-300"
            >
              ← Back to companies
            </Link>
            <Link
              href="/"
              className="text-xs text-emerald-400 hover:text-emerald-300"
            >
              ← Back to jobs
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const jobs = await getJobsByCompanySlug(company.slug);

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100">
      <div className="max-w-4xl mx-auto px-4 py-10">
        {/* Back Navigation */}
        <div className="mb-6">
          <Link
            href="/companies"
            className="text-xs text-slate-400 hover:text-slate-200"
          >
            ← Back to companies
          </Link>
        </div>

        {/* Company Header */}
        <header className="mb-8">
          <div className="flex items-start gap-4 mb-6">
            {/* Company Logo */}
            <CompanyLogo name={company.name} domain={company.domain} size="large" />

            {/* Company Info */}
            <div className="flex-1">
              <h1 className="text-2xl md:text-3xl font-bold text-slate-50 mb-2">
                {company.name}
              </h1>
              
              {company.remote_policy && (
                <span className="inline-block px-3 py-1 text-xs rounded-full bg-slate-800 text-slate-200 uppercase tracking-wide mb-3">
                  {company.remote_policy}
                </span>
              )}

              {/* Website Links */}
              <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
                {company.website_url && (
                  <a
                    href={company.website_url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs text-emerald-400 hover:text-emerald-300"
                  >
                    Website
                  </a>
                )}
                {company.website_url && company.linkedin_url && (
                  <span className="text-xs text-slate-500">·</span>
                )}
                {company.linkedin_url && (
                  <a
                    href={company.linkedin_url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs text-emerald-400 hover:text-emerald-300"
                  >
                    LinkedIn
                  </a>
                )}
                {company.careers_url && (
                  <>
                    {(company.website_url || company.linkedin_url) && (
                      <span className="text-xs text-slate-500">·</span>
                    )}
                    <a
                      href={company.careers_url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs text-emerald-400 hover:text-emerald-300"
                    >
                      Careers →
                    </a>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Meta Grid */}
          <div className="mt-6 grid gap-4 sm:grid-cols-2 md:grid-cols-3">
            <div className="p-3 rounded-lg bg-slate-900 border border-slate-800">
              <p className="text-xs text-slate-400 mb-1">Industry</p>
              <p className="text-sm text-slate-200">
                {company.industry || '-'}
              </p>
            </div>
            <div className="p-3 rounded-lg bg-slate-900 border border-slate-800">
              <p className="text-xs text-slate-400 mb-1">Headquarters</p>
              <p className="text-sm text-slate-200">
                {company.headquarters || '-'}
              </p>
            </div>
            <div className="p-3 rounded-lg bg-slate-900 border border-slate-800">
              <p className="text-xs text-slate-400 mb-1">Team Size</p>
              <p className="text-sm text-slate-200">
                {company.team_size || '-'}
              </p>
            </div>
            <div className="p-3 rounded-lg bg-slate-900 border border-slate-800">
              <p className="text-xs text-slate-400 mb-1">Founded</p>
              <p className="text-sm text-slate-200">
                {company.founded_year || '-'}
              </p>
            </div>
            <div className="p-3 rounded-lg bg-slate-900 border border-slate-800">
              <p className="text-xs text-slate-400 mb-1">Remote</p>
              <p className="text-sm text-slate-200">
                {company.remote_policy || '-'}
              </p>
            </div>
          </div>
        </header>

        {/* Company Description */}
        {company.description && (
          <section className="mt-6 pt-6 border-t border-slate-800">
            <h2 className="text-lg font-semibold text-slate-50 mb-2">
              About {company.name}
            </h2>
            <p className="text-sm text-slate-300 whitespace-pre-line">
              {company.description}
            </p>
          </section>
        )}

        {/* Company Culture */}
        {company.culture && (
          <section className="mt-6 pt-6 border-t border-slate-800">
            <h2 className="text-lg font-semibold text-slate-50 mb-2">Company Culture</h2>
            <p className="text-sm text-slate-300 whitespace-pre-line">
              {company.culture}
            </p>
          </section>
        )}

        {/* Our Values */}
        {company.company_values && (
          <section className="mt-6 pt-6 border-t border-slate-800">
            <h2 className="text-lg font-semibold text-slate-50 mb-2">Our Values</h2>
            <p className="text-sm text-slate-300 whitespace-pre-line">
              {company.company_values}
            </p>
          </section>
        )}

        {/* Benefits & Perks */}
        {company.benefits && (
          <section className="mt-6 pt-6 border-t border-slate-800">
            <h2 className="text-lg font-semibold text-slate-50 mb-2">Benefits & Perks</h2>
            <p className="text-sm text-slate-300 whitespace-pre-line">
              {company.benefits}
            </p>
          </section>
        )}

        {/* Jobs Section */}
        <section className="mt-8 pt-8 border-t border-slate-800">
          <h2 className="text-lg font-semibold text-slate-50 mb-4">
            Open Positions ({jobs.length})
          </h2>

          {jobs && jobs.length > 0 ? (
            <div className="space-y-3">
              {jobs.map((job) => (
                <div
                  key={job.id}
                  className="p-4 rounded-lg bg-slate-900 border border-slate-800 hover:border-slate-700 transition-colors"
                >
                  {job.slug ? (
                    <Link href={`/jobs/${job.slug}`}>
                      <h3 className="text-base font-semibold text-slate-50 mb-1 hover:text-emerald-400 transition-colors">
                        {job.title}
                      </h3>
                    </Link>
                  ) : (
                    <h3 className="text-base font-semibold text-slate-50 mb-1">
                      {job.title}
                    </h3>
                  )}
                  <div className="flex items-center gap-2 text-xs text-slate-400">
                    <span>{job.location || 'Anywhere'}</span>
                    {job.posted_at && (
                      <>
                        <span>•</span>
                        <span>
                          {new Date(job.posted_at).toLocaleDateString()}
                        </span>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-slate-400 italic">
              No open positions currently listed for this company.
            </p>
          )}
        </section>
      </div>
    </main>
  );
}

