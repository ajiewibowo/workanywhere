-- ==========================================
-- Companies Logo URL Migration
-- WorkAnywhere.pro - Ensure logo_url column exists
-- ==========================================
-- 
-- RUN THIS IN SUPABASE SQL EDITOR
-- 
-- This migration ensures the logo_url column exists in companies table.
-- Idempotent: safe to run multiple times.
-- ==========================================

alter table public.companies
add column if not exists logo_url text;

-- ==========================================
-- MIGRATION COMPLETE
-- ==========================================
-- Next: Run the sync script: npm run sync:company-logos

