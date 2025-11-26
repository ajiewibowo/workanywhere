import { createServerClient } from '@/lib/supabase/server';

export type CompanyInsights = {
  companyId: string;
  remoteLevel: 'remote_first' | 'remote_friendly' | 'hybrid' | 'office_first' | 'unknown';
  hiringRegions: string[];
  coreTimezones: string | null;
  roleMix: Array<{
    key: string;
    label: string;
    percent: number;
    count: number;
  }>;
  skillsSnapshot: string[];
  lastJobPostedAt: string | null;
  recentJobCount7d: number;
  recentJobCount30d: number;
  hiringStatus: 'active' | 'steady' | 'quiet' | 'paused' | 'unknown';
  totalOpenPositions: number;
};

export type CompanyTechStack = {
  primaryTech?: string[];
  frontend?: string[];
  backend?: string[];
  database?: string[];
  infra?: string[];
  devops?: string[];
  dataMl?: string[];
  tools?: string[];
  confidence?: number | null;
};

export type Company = {
  id: string;
  name: string;
  slug: string;
  domain: string | null;
  website_url: string | null;
  careers_url: string | null;
  logo_url: string | null;
  description: string | null;
  tagline: string | null;
  remote_policy: string | null;
  industry: string | null;
  headquarters: string | null;
  team_size: string | null;
  founded_year: number | null;
  linkedin_url: string | null;
  culture: string | null;
  company_values: string | null;
  benefits: string | null;
  open_positions_count: number | null;
  created_at: string;
  techStack?: CompanyTechStack;
};

export type CompanyWithInsights = {
  company: Company;
  insights: CompanyInsights | null;
};

/**
 * Get company by slug with its insights
 * Returns null if company not found
 */
export async function getCompanyWithInsights(
  slug: string
): Promise<CompanyWithInsights | null> {
  const supabase = createServerClient();

  // Fetch company
  const { data: company, error: companyError } = await supabase
    .from('companies')
    .select(`
      id,
      name,
      slug,
      domain,
      logo_url,
      description,
      tagline,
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
      benefits,
      open_positions_count,
      created_at
    `)
    .eq('slug', slug)
    .maybeSingle();

  if (companyError) {
    console.error('Error fetching company:', companyError);
    return null;
  }

  if (!company) {
    return null;
  }

  // Fetch insights (LEFT JOIN equivalent - may be null)
  const { data: insightsRow, error: insightsError } = await supabase
    .from('company_insights')
    .select('*')
    .eq('company_id', company.id)
    .maybeSingle();

  if (insightsError) {
    console.error('Error fetching company insights:', insightsError);
    // Don't fail if insights don't exist - return company without insights
  }

  // Fetch tech stack (LEFT JOIN equivalent - may be null)
  const { data: techStackRow, error: techStackError } = await supabase
    .from('company_tech_stack')
    .select('*')
    .eq('company_id', company.id)
    .maybeSingle();

  if (techStackError) {
    console.error('Error fetching company tech stack:', techStackError);
    // Don't fail if tech stack doesn't exist - return company without tech stack
  }

  // Map insights row to CompanyInsights type with defaults
  const insights: CompanyInsights | null = insightsRow
    ? {
        companyId: insightsRow.company_id,
        remoteLevel:
          (insightsRow.remote_level as CompanyInsights['remoteLevel']) || 'unknown',
        hiringRegions: insightsRow.hiring_regions || [],
        coreTimezones: insightsRow.core_timezones || null,
        roleMix: Array.isArray(insightsRow.role_mix)
          ? insightsRow.role_mix.map((item: any) => ({
              key: item.key || '',
              label: item.label || '',
              percent: typeof item.percent === 'number' ? item.percent : 0,
              count: typeof item.count === 'number' ? item.count : 0,
            }))
          : [],
        skillsSnapshot: insightsRow.skills_snapshot || [],
        lastJobPostedAt: insightsRow.last_job_posted_at || null,
        recentJobCount7d: insightsRow.recent_job_count_7d || 0,
        recentJobCount30d: insightsRow.recent_job_count_30d || 0,
        hiringStatus:
          (insightsRow.hiring_status as CompanyInsights['hiringStatus']) || 'unknown',
        totalOpenPositions: insightsRow.total_open_positions || 0,
      }
    : null;

  // Map tech stack row to CompanyTechStack type
  // Only include if at least one array has data
  const hasAnyTechData = techStackRow && (
    (techStackRow.primary_tech && techStackRow.primary_tech.length > 0) ||
    (techStackRow.frontend && techStackRow.frontend.length > 0) ||
    (techStackRow.backend && techStackRow.backend.length > 0) ||
    (techStackRow.database && techStackRow.database.length > 0) ||
    (techStackRow.infra && techStackRow.infra.length > 0) ||
    (techStackRow.devops && techStackRow.devops.length > 0) ||
    (techStackRow.data_ml && techStackRow.data_ml.length > 0) ||
    (techStackRow.tools && techStackRow.tools.length > 0)
  );

  const techStack: CompanyTechStack | undefined = hasAnyTechData
    ? {
        primaryTech: techStackRow.primary_tech ?? [],
        frontend: techStackRow.frontend ?? [],
        backend: techStackRow.backend ?? [],
        database: techStackRow.database ?? [],
        infra: techStackRow.infra ?? [],
        devops: techStackRow.devops ?? [],
        dataMl: techStackRow.data_ml ?? [],
        tools: techStackRow.tools ?? [],
        confidence: techStackRow.confidence ?? null,
      }
    : undefined;

  return {
    company: {
      ...company,
      techStack,
    },
    insights,
  };
}

