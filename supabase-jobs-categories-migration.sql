-- ==========================================
-- Jobs Categories Migration
-- WorkAnywhere.pro - Add categories array column to jobs table
-- ==========================================
-- 
-- RUN THIS IN SUPABASE SQL EDITOR
-- 
-- This migration adds a categories column to the jobs table:
-- - categories: text[] array for storing job category slugs
-- ==========================================

-- Add categories array column to jobs
do $$
begin
  if not exists (
    select 1 from information_schema.columns 
    where table_schema = 'public' 
    and table_name = 'jobs' 
    and column_name = 'categories'
  ) then
    alter table public.jobs add column categories text[] DEFAULT '{}'::text[];
  end if;
end $$;

-- Create index for categories array queries (GIN index for array containment)
create index if not exists idx_jobs_categories on public.jobs using gin(categories);

-- ==========================================
-- MIGRATION COMPLETE
-- ==========================================
-- The categories column is now available for storing job category slugs.
-- Categories will be automatically inferred from job titles during upsert.

