import { createClient } from '@supabase/supabase-js';
import Link from 'next/link';

// Type definitions
interface Company {
  id: string;
  name: string;
  slug: string;
  domain: string | null;
}

interface JobRow {
  id: string;
  title: string;
  company: string;
  company_id: string | null;
  location: string;
  remote_type: string | null;
  employment_type: string | null;
  salary: string | null;
  description: string | null;
  slug: string | null;
  source: string;
  source_url: string;
  apply_url: string;
  posted_at: string;
  created_at: string;
}

interface Job extends JobRow {
  companies: Company | null;
}

// Constants
const PAGE_SIZE = 50;

// Normalize company names for matching (case-insensitive, removes common suffixes like Inc, LLC, Ltd, etc.)
function normalizeCompanyName(name: string): string {
  return name
    .toLowerCase()
    .replace(/\s+(inc|llc|ltd|limited|co|corporation|corp)\.?$/gi, '')
    .trim();
}

async function getJobs(searchQuery?: string, page: number = 1): Promise<{ jobs: Job[]; count: number }> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    console.warn('Supabase environment variables not set');
    return { jobs: [], count: 0 };
  }

  try {
    const supabase = createClient(supabaseUrl, supabaseAnonKey);

    const from = (page - 1) * PAGE_SIZE;
    const to = from + PAGE_SIZE - 1;

    // Fetch jobs with pagination
    let query = supabase
      .from("jobs")
      .select(`
        id,
        title,
        company,
        company_id,
        location,
        remote_type,
        employment_type,
        salary,
        description,
        slug,
        source,
        source_url,
        apply_url,
        posted_at,
        created_at
      `, { count: "exact" })
      .order("posted_at", { ascending: false, nullsFirst: false })
      .order("created_at", { ascending: false })
      .range(from, to);

    if (searchQuery) {
      query = query.or(
        `title.ilike.%${searchQuery}%,company.ilike.%${searchQuery}%,location.ilike.%${searchQuery}%`
      );
    }

    const { data: jobRows, error, count } = await query;

    if (error) {
      console.error("Error fetching jobs:", error);
      return { jobs: [], count: 0 };
    }

    if (!jobRows || jobRows.length === 0) {
      return { jobs: [], count: count || 0 };
    }

    // Fetch all companies from the database
    const { data: companies, error: companiesError } = await supabase
      .from("companies")
      .select("id, name, slug, domain");

    if (companiesError) {
      console.error("Error fetching companies:", companiesError);
    }

    // Build name-based lookup map with normalized company names
    const companiesByName: Record<string, Company> = {};
    if (companies?.length) {
      companies.forEach((company) => {
        if (company.name) {
          const normalizedName = normalizeCompanyName(company.name);
          companiesByName[normalizedName] = company;
        }
      });
    }

    // Match each job with its company by normalizing job.company and looking it up
    const jobs: Job[] = jobRows.map((job) => {
      const normalizedJobCompany = job.company ? normalizeCompanyName(job.company) : "";
      const matchedCompany = normalizedJobCompany ? companiesByName[normalizedJobCompany] : null;

      return {
        ...job,
        companies: matchedCompany,
      };
    });

    return { jobs, count: count || 0 };
  } catch (error) {
    console.error("Error fetching jobs:", error);
    return { jobs: [], count: 0 };
  }
}


export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  const sp = await searchParams;
  const q = (sp.q ?? "").trim();
  const page = Math.max(1, Number(sp.page ?? "1") || 1);
  const { jobs, count } = await getJobs(q || undefined, page);
  
  const totalPages = Math.ceil(count / PAGE_SIZE);
  const from = (page - 1) * PAGE_SIZE + 1;
  const to = Math.min(page * PAGE_SIZE, count);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-50">
      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Header and Search Form - Sticky */}
        <div className="sticky top-0 z-10 bg-slate-950/90 backdrop-blur-sm pb-4 mb-4">
          <header className="mb-6">
            <h1 className="text-3xl font-bold text-slate-50">
              🌍 WorkAnywhere.pro
            </h1>
            <p className="text-slate-400 mt-2 text-sm md:text-base">
              Remote jobs from companies around the world, in one place.
            </p>
          </header>

          {/* Search Form */}
          <form
            className="mt-6 flex gap-3"
            action="/"
            method="GET"
          >
            <input
              type="text"
              name="q"
              defaultValue={q}
              placeholder="Search by title, company, or location..."
              className="flex-1 rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            {page > 1 && <input type="hidden" name="page" value="1" />}
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-emerald-500 text-sm font-medium text-black hover:bg-emerald-400"
            >
              Search
            </button>
          </form>
        </div>


        {/* Jobs List */}
        {jobs.length === 0 ? (
          <div className="mt-8 rounded-lg border border-slate-800 bg-slate-900/60 p-12 text-center">
            <p className="text-lg text-slate-400">
              {q
                ? `No jobs found for "${q}". Try a different keyword.`
                : "No jobs found."}
            </p>
          </div>
        ) : (
          <>
            <ul className="mt-6 grid gap-4">
              {jobs
                .filter((job) => job.slug)
                .map((job) => {
                  const snippet =
                    job.description && job.description.length > 180
                      ? job.description.slice(0, 180) + "…"
                      : job.description;

                  const company = job.companies;
                  const companyName = company?.name ?? job.company ?? "Unknown company";
                  const domain = company?.domain ?? null;

                  const formattedPostedAt = job.posted_at
                    ? new Date(job.posted_at).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })
                    : null;

                  return (
                    <li
                      key={job.id}
                      className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 hover:shadow-md hover:scale-[1.01] transition-transform"
                    >
                      <div className="flex items-start gap-4">
                        {/* Company Logo */}
                        {company?.slug ? (
                          <Link href={`/companies/${company.slug}`} className="shrink-0 cursor-pointer">
                            {domain && process.env.NEXT_PUBLIC_LOGODEV_TOKEN ? (
                              <img
                                src={`https://img.logo.dev/${domain}?token=${process.env.NEXT_PUBLIC_LOGODEV_TOKEN}`}
                                alt={companyName}
                                className="w-10 h-10 rounded-lg object-cover"
                              />
                            ) : (
                              <div className="w-10 h-10 flex items-center justify-center bg-slate-700 text-white font-semibold rounded-lg">
                                {companyName.charAt(0).toUpperCase()}
                              </div>
                            )}
                          </Link>
                        ) : company ? (
                          <div className="shrink-0">
                            {domain && process.env.NEXT_PUBLIC_LOGODEV_TOKEN ? (
                              <img
                                src={`https://img.logo.dev/${domain}?token=${process.env.NEXT_PUBLIC_LOGODEV_TOKEN}`}
                                alt={companyName}
                                className="w-10 h-10 rounded-lg object-cover"
                              />
                            ) : (
                              <div className="w-10 h-10 flex items-center justify-center bg-slate-700 text-white font-semibold rounded-lg">
                                {companyName.charAt(0).toUpperCase()}
                              </div>
                            )}
                          </div>
                        ) : null}

                        {/* Job Content */}
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-3">
                            <div className="flex-1">
                              {job.slug ? (
                                <h2 className="text-lg font-semibold text-slate-50">
                                  <Link href={`/jobs/${job.slug}`} className="hover:underline">
                                    {job.title}
                                  </Link>
                                </h2>
                              ) : (
                                <h2 className="text-lg font-semibold text-slate-50">
                                  {job.title}
                                </h2>
                              )}
                              <p className="text-sm text-slate-400 mt-1">
                                {company ? (
                                  <>
                                    {company.slug ? (
                                      <Link 
                                        href={`/companies/${company.slug}`} 
                                        className="hover:underline font-medium"
                                      >
                                        {companyName}
                                      </Link>
                                    ) : (
                                      <span>{companyName}</span>
                                    )}
                                    {" • "}
                                  </>
                                ) : (
                                  <>{companyName} • </>
                                )}
                                {job.location || "Anywhere"}
                                {formattedPostedAt && ` • ${formattedPostedAt}`}
                              </p>

                              {snippet && (
                                <p className="mt-2 text-sm text-slate-300 line-clamp-3">
                                  {snippet}
                                </p>
                              )}

                              <div className="mt-2 flex flex-wrap gap-2 text-xs">
                                {job.remote_type && (
                                  <span className="px-2 py-1 rounded-full bg-slate-800 text-slate-200 uppercase tracking-wide">
                                    {job.remote_type}
                                  </span>
                                )}
                                {job.employment_type && (
                                  <span className="px-2 py-1 rounded-full bg-slate-800 text-slate-200">
                                    {job.employment_type}
                                  </span>
                                )}
                                {job.salary && (
                                  <span className="px-2 py-1 rounded-full bg-slate-800 text-emerald-300">
                                    {job.salary}
                                  </span>
                                )}
                              </div>
                            </div>

                            {job.slug && (
                              <Link
                                href={`/jobs/${job.slug}`}
                                className="inline-flex items-center justify-center px-4 py-2 text-sm rounded-lg bg-emerald-500 text-black font-medium hover:bg-emerald-400 whitespace-nowrap"
                              >
                                View job
                              </Link>
                            )}
                          </div>
                        </div>
                      </div>
                    </li>
                  );
                })}
            </ul>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="mt-8 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="text-sm text-slate-400">
                  <p>Page {page} of {totalPages}</p>
                  <p className="mt-1">Showing {from}–{to} of {count} jobs</p>
                </div>
                <div className="flex gap-2">
                  <Link
                    href={`/?page=${page - 1}${q ? `&q=${encodeURIComponent(q)}` : ""}`}
                    className={`px-4 py-2 rounded-lg text-sm font-medium ${
                      page === 1
                        ? "pointer-events-none opacity-40 bg-slate-800 text-slate-500"
                        : "bg-slate-800 text-slate-200 hover:bg-slate-700 cursor-pointer"
                    }`}
                  >
                    Previous
                  </Link>
                  <Link
                    href={`/?page=${page + 1}${q ? `&q=${encodeURIComponent(q)}` : ""}`}
                    className={`px-4 py-2 rounded-lg text-sm font-medium ${
                      page === totalPages
                        ? "pointer-events-none opacity-40 bg-slate-800 text-slate-500"
                        : "bg-slate-800 text-slate-200 hover:bg-slate-700 cursor-pointer"
                    }`}
                  >
                    Next
                  </Link>
                </div>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
