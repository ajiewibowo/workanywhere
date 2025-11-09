-- ==========================================
-- Jobs ATS Migration
-- WorkAnywhere.pro - Add ATS-specific columns to jobs table
-- ==========================================
-- 
-- RUN THIS IN SUPABASE SQL EDITOR
-- 
-- This migration adds columns needed for ATS job deduplication:
-- - source_job_id: unique job identifier from the ATS or API
-- - source_posted_at: original posted date from ATS
-- - is_ats: flag to mark jobs coming from ATS layer (vs aggregator)
-- ==========================================

-- ==========================================
-- STEP 1: Add source_job_id column
-- ==========================================
do $$
begin
  if not exists (
    select 1 from information_schema.columns 
    where table_schema = 'public' 
    and table_name = 'jobs' 
    and column_name = 'source_job_id'
  ) then
    alter table public.jobs add column source_job_id text;
  end if;
end $$;

-- ==========================================
-- STEP 2: Add source_posted_at column
-- ==========================================
do $$
begin
  if not exists (
    select 1 from information_schema.columns 
    where table_schema = 'public' 
    and table_name = 'jobs' 
    and column_name = 'source_posted_at'
  ) then
    alter table public.jobs add column source_posted_at timestamptz;
  end if;
end $$;

-- ==========================================
-- STEP 3: Add is_ats column
-- ==========================================
do $$
begin
  if not exists (
    select 1 from information_schema.columns 
    where table_schema = 'public' 
    and table_name = 'jobs' 
    and column_name = 'is_ats'
  ) then
    alter table public.jobs add column is_ats boolean default false;
  end if;
end $$;

-- ==========================================
-- STEP 4: Create indexes for ATS deduplication
-- ==========================================
-- Index for source_job_id lookups
create index if not exists idx_jobs_source_job_id on public.jobs(source_job_id) where source_job_id is not null;

-- Unique index for deduplication on (source, source_job_id)
-- Only applies when source_job_id is not null
create unique index if not exists jobs_source_source_job_id_key
  on public.jobs (source, source_job_id)
  where source_job_id is not null;

-- Index for is_ats filtering
create index if not exists idx_jobs_is_ats on public.jobs(is_ats);

-- ==========================================
-- MIGRATION COMPLETE
-- ==========================================
-- Next: Run the ATS sync script: npm run sync:ats

