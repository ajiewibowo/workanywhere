-- Add domain enrichment status tracking columns to companies table
-- This prevents retrying companies that Logo.dev couldn't find a domain for

alter table public.companies
  add column if not exists domain_enrichment_status text, -- e.g. 'success', 'not_found', 'error'
  add column if not exists domain_enriched_at timestamptz;

-- Add index for efficient querying
create index if not exists idx_companies_domain_enrichment_status 
  on public.companies(domain_enrichment_status) 
  where domain is null;

-- Add comment explaining the status values
comment on column public.companies.domain_enrichment_status is 
  'Status of domain enrichment: success (domain found), not_found (no domain found), error (API/network error)';

comment on column public.companies.domain_enriched_at is 
  'Timestamp of the last domain enrichment attempt';

