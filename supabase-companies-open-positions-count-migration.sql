-- ==========================================
-- Companies Open Positions Count Migration
-- WorkAnywhere.pro - Add open_positions_count column to companies table
-- ==========================================
-- 
-- RUN THIS IN SUPABASE SQL EDITOR
-- 
-- This migration adds the open_positions_count integer column to track
-- the number of open job positions for each company.
-- This column will be synced periodically by the sync-company-job-count script.
-- ==========================================

alter table public.companies
  add column if not exists open_positions_count integer default 0;

-- Optional: Create index for efficient queries filtering/sorting by open_positions_count
create index if not exists idx_companies_open_positions_count on public.companies(open_positions_count);

-- ==========================================
-- MIGRATION COMPLETE
-- ==========================================
-- You can now run the sync script: npm run sync:company-job-count

