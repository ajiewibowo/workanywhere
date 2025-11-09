-- ==========================================
-- Jobs Deduplication Migration
-- WorkAnywhere.pro - Add deduplication flag for aggregator jobs
-- ==========================================
-- 
-- RUN THIS IN SUPABASE SQL EDITOR
-- 
-- This migration adds a column to mark aggregator jobs that are duplicates
-- of ATS jobs, so we can hide them from the main listing.
-- ==========================================

-- ==========================================
-- STEP 1: Add is_duplicate_of_ats column
-- ==========================================
do $$
begin
  if not exists (
    select 1 from information_schema.columns 
    where table_schema = 'public' 
    and table_name = 'jobs' 
    and column_name = 'is_duplicate_of_ats'
  ) then
    alter table public.jobs add column is_duplicate_of_ats boolean default false;
  end if;
end $$;

-- ==========================================
-- STEP 2: Create index for filtering duplicates
-- ==========================================
create index if not exists idx_jobs_is_duplicate_of_ats 
  on public.jobs(is_duplicate_of_ats) 
  where is_duplicate_of_ats = true;

-- ==========================================
-- MIGRATION COMPLETE
-- ==========================================
-- Next: Run the deduplication function after ATS sync

