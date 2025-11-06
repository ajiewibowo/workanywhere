-- ==========================================
-- Companies Enrichment Migration
-- WorkAnywhere.pro - Add enrichment columns to companies table
-- ==========================================
-- 
-- RUN THIS IN SUPABASE SQL EDITOR
-- 
-- This migration adds columns needed for company enrichment:
-- - industry
-- - headquarters
-- - team_size
-- - founded_year
-- - linkedin_url
-- ==========================================

-- Add industry column
do $$
begin
  if not exists (
    select 1 from information_schema.columns 
    where table_schema = 'public' 
    and table_name = 'companies' 
    and column_name = 'industry'
  ) then
    alter table public.companies add column industry text;
  end if;
end $$;

-- Add headquarters column
do $$
begin
  if not exists (
    select 1 from information_schema.columns 
    where table_schema = 'public' 
    and table_name = 'companies' 
    and column_name = 'headquarters'
  ) then
    alter table public.companies add column headquarters text;
  end if;
end $$;

-- Add team_size column
do $$
begin
  if not exists (
    select 1 from information_schema.columns 
    where table_schema = 'public' 
    and table_name = 'companies' 
    and column_name = 'team_size'
  ) then
    alter table public.companies add column team_size text;
  end if;
end $$;

-- Add founded_year column
do $$
begin
  if not exists (
    select 1 from information_schema.columns 
    where table_schema = 'public' 
    and table_name = 'companies' 
    and column_name = 'founded_year'
  ) then
    alter table public.companies add column founded_year integer;
  end if;
end $$;

-- Add linkedin_url column
do $$
begin
  if not exists (
    select 1 from information_schema.columns 
    where table_schema = 'public' 
    and table_name = 'companies' 
    and column_name = 'linkedin_url'
  ) then
    alter table public.companies add column linkedin_url text;
  end if;
end $$;

-- ==========================================
-- MIGRATION COMPLETE
-- ==========================================
-- You can now run the enrichment script: npx tsx scripts/enrich-companies.ts

