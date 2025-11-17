-- ==========================================
-- Logo V2 Migration
-- WorkAnywhere.pro - Add logo status tracking columns
-- ==========================================
-- 
-- RUN THIS IN SUPABASE SQL EDITOR
-- 
-- This migration will:
-- 1. Add logo_source column (text)
-- 2. Add logo_status column (text with check constraint)
-- 3. Add logo_checked_at column (timestamptz)
-- ==========================================

-- Add logo_source column
alter table public.companies
  add column if not exists logo_source text;

-- Add logo_status column with check constraint
do $$
begin
  if not exists (
    select 1 from information_schema.columns 
    where table_schema = 'public' 
    and table_name = 'companies' 
    and column_name = 'logo_status'
  ) then
    alter table public.companies 
      add column logo_status text check (logo_status in ('pending','ok','failed','blocked','no-domain')) default 'pending';
  end if;
end $$;

-- Add logo_checked_at column
alter table public.companies
  add column if not exists logo_checked_at timestamptz;

-- Create index for logo_status lookups (for cron queries)
create index if not exists idx_companies_logo_status on public.companies(logo_status) where logo_status is not null;

-- Create index for domain + logo_status composite queries
create index if not exists idx_companies_domain_logo_status on public.companies(domain, logo_status) where domain is not null and logo_status is not null;

-- ==========================================
-- MIGRATION COMPLETE
-- ==========================================

