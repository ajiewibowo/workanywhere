-- ==========================================
-- Companies ATS Integration Migration
-- WorkAnywhere.pro - Add ATS provider columns to companies table
-- ==========================================
-- 
-- RUN THIS IN SUPABASE SQL EDITOR
-- 
-- This migration adds columns for dynamic ATS integration:
-- - ats_provider: provider name (e.g., "ashby", "recruitee", "greenhouse", "lever", "workable")
-- - ats_key: custom identifier like subdomain, slug, or job_board_name
-- ==========================================

-- ==========================================
-- STEP 1: Add ats_provider column
-- ==========================================
do $$
begin
  if not exists (
    select 1 from information_schema.columns 
    where table_schema = 'public' 
    and table_name = 'companies' 
    and column_name = 'ats_provider'
  ) then
    alter table public.companies add column ats_provider text;
  end if;
end $$;

-- ==========================================
-- STEP 2: Add ats_key column
-- ==========================================
do $$
begin
  if not exists (
    select 1 from information_schema.columns 
    where table_schema = 'public' 
    and table_name = 'companies' 
    and column_name = 'ats_key'
  ) then
    alter table public.companies add column ats_key text;
  end if;
end $$;

-- ==========================================
-- STEP 3: Create indexes for ATS lookups
-- ==========================================
-- Index for filtering companies by ATS provider
create index if not exists idx_companies_ats_provider on public.companies(ats_provider) where ats_provider is not null;

-- Composite index for efficient ATS sync queries
create index if not exists idx_companies_ats_provider_key on public.companies(ats_provider, ats_key) where ats_provider is not null and ats_key is not null;

-- ==========================================
-- MIGRATION COMPLETE
-- ==========================================
-- Next: Update companies table with ATS provider information
-- Example:
--   UPDATE companies SET ats_provider = 'ashby', ats_key = 'Ashby' WHERE name = 'Ashby';
--   UPDATE companies SET ats_provider = 'recruitee', ats_key = 'remote' WHERE name = 'Remote';

