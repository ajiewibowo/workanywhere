-- ==========================================
-- Jobs Enrichment Migration
-- WorkAnywhere.pro - Add enrichment columns to jobs table
-- ==========================================
-- 
-- RUN THIS IN SUPABASE SQL EDITOR
-- 
-- This migration adds columns needed for job enrichment:
-- - job_summary: 2-3 sentence summary of the role
-- - job_perks: 2-4 sentence summary of benefits & culture
-- ==========================================

-- Add job_summary column
do $$
begin
  if not exists (
    select 1 from information_schema.columns 
    where table_schema = 'public' 
    and table_name = 'jobs' 
    and column_name = 'job_summary'
  ) then
    alter table public.jobs add column job_summary text;
  end if;
end $$;

-- Add job_perks column
do $$
begin
  if not exists (
    select 1 from information_schema.columns 
    where table_schema = 'public' 
    and table_name = 'jobs' 
    and column_name = 'job_perks'
  ) then
    alter table public.jobs add column job_perks text;
  end if;
end $$;

-- ==========================================
-- MIGRATION COMPLETE
-- ==========================================
-- You can now run the enrichment script: npx tsx scripts/enrich-jobs.ts

