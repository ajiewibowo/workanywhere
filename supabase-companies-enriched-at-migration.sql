-- ==========================================
-- Companies Enriched At Migration
-- WorkAnywhere.pro - Add enriched_at column to companies table
-- ==========================================
-- 
-- RUN THIS IN SUPABASE SQL EDITOR
-- 
-- This migration adds the enriched_at timestamp column to track
-- when a company was last enriched, preventing re-enrichment
-- within a short time period (e.g., 3 days).
-- ==========================================

alter table public.companies
  add column if not exists enriched_at timestamptz;

-- Optional: Create index for efficient queries filtering by enriched_at
create index if not exists idx_companies_enriched_at on public.companies(enriched_at);

-- ==========================================

