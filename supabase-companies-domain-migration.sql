-- ==========================================
-- Add domain column to companies table
-- WorkAnywhere.pro - Companies Domain Migration
-- ==========================================
-- 
-- RUN THIS IN SUPABASE SQL EDITOR
-- 
-- This migration will:
-- 1. Add domain column to companies table
-- ==========================================

alter table public.companies
add column if not exists domain text;

-- Optional: Add index for domain lookups (if needed later)
-- create index if not exists idx_companies_domain on public.companies(domain);

-- ==========================================
-- Manual domain updates (example):
-- ==========================================
-- update public.companies set domain = 'mercor.com' where slug = 'mercor';
-- update public.companies set domain = 'canva.com' where slug = 'canva';
-- update public.companies set domain = 'dropbox.com' where slug = 'dropbox';

