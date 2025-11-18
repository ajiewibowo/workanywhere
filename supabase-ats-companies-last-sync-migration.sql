-- ==========================================
-- ATS Companies Last Sync Fields Migration
-- WorkAnywhere.pro - Add last sync tracking columns
-- ==========================================
-- 
-- RUN THIS IN SUPABASE SQL EDITOR
-- 
-- This migration adds columns to track last sync metadata for each ATS company:
-- - last_synced_at: timestamp of last successful sync
-- - last_sync_jobs_count: number of jobs processed in last sync
-- - last_sync_error: error message if last sync failed
-- ==========================================

alter table public.ats_companies
  add column if not exists last_synced_at timestamptz,
  add column if not exists last_sync_jobs_count integer,
  add column if not exists last_sync_error text;

-- ==========================================
-- MIGRATION COMPLETE
-- ==========================================
-- Next: Run sync-ats.ts script to populate these fields

