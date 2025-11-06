-- ==========================================
-- Jobs Company Logo Migration
-- WorkAnywhere.pro - Add company_logo column to jobs table
-- ==========================================
-- 
-- RUN THIS IN SUPABASE SQL EDITOR
-- 
-- This migration adds a company_logo column to the jobs table.
-- Idempotent: safe to run multiple times.
-- ==========================================

alter table public.jobs
add column if not exists company_logo text;

-- ==========================================
-- MIGRATION COMPLETE
-- ==========================================
-- After running this migration, you can:
-- 1. Update jobs with logo URLs from your scrapers
-- 2. Run the sync script: npm run sync:company-logos

