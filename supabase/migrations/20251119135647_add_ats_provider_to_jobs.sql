-- ==========================================
-- Add ats_provider column to jobs table
-- WorkAnywhere.pro - Emergency fix for production
-- ==========================================
-- 
-- RUN THIS IN SUPABASE SQL EDITOR (already applied in production)
-- This migration adds the ats_provider column to match production schema
-- ==========================================

ALTER TABLE public.jobs
ADD COLUMN IF NOT EXISTS ats_provider text;

