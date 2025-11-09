-- ==========================================
-- Jobs Description HTML Migration
-- WorkAnywhere.pro - Add description_html column to jobs table
-- ==========================================
-- 
-- RUN THIS IN SUPABASE SQL EDITOR
-- 
-- This migration adds a description_html column to store HTML job descriptions
-- from ATS sources (Greenhouse, Lever, Workable, Jobicy).
-- This allows rendering rich HTML content on job detail pages.
-- ==========================================

-- Add description_html column
do $$
begin
  if not exists (
    select 1 from information_schema.columns 
    where table_schema = 'public' 
    and table_name = 'jobs' 
    and column_name = 'description_html'
  ) then
    alter table public.jobs add column description_html text;
  end if;
end $$;

-- ==========================================
-- MIGRATION COMPLETE
-- ==========================================
-- After running this migration:
-- 1. Run the ATS sync script: npm run sync:ats
-- 2. Job detail pages will automatically render description_html when available

