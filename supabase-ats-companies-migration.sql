-- ==========================================
-- ATS Companies Migration
-- WorkAnywhere.pro - ATS Sync Configuration Table
-- ==========================================
-- 
-- RUN THIS IN SUPABASE SQL EDITOR
-- 
-- This migration creates the ats_companies table to configure
-- which ATS sources (Greenhouse, Lever, Workable, Jobicy) to sync from.
-- ==========================================

-- ==========================================
-- STEP 1: Enable UUID extension (if not already enabled)
-- ==========================================
create extension if not exists "uuid-ossp";

-- ==========================================
-- STEP 2: Create ats_companies table
-- ==========================================
create table if not exists public.ats_companies (
  id uuid primary key default uuid_generate_v4(),
  company_name text not null,
  slug text unique not null,
  ats_type text not null check (ats_type in ('greenhouse', 'lever', 'workable', 'jobicy')),
  base_url text not null,
  supabase_company_id uuid references public.companies(id) on delete set null,
  is_active boolean default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- ==========================================
-- STEP 3: Create indexes for ats_companies table
-- ==========================================
create index if not exists idx_ats_companies_slug on public.ats_companies(slug);
create index if not exists idx_ats_companies_ats_type on public.ats_companies(ats_type);
create index if not exists idx_ats_companies_is_active on public.ats_companies(is_active);
create index if not exists idx_ats_companies_supabase_company_id on public.ats_companies(supabase_company_id);

-- ==========================================
-- STEP 4: Enable Row Level Security for ats_companies
-- ==========================================
alter table public.ats_companies enable row level security;

-- ==========================================
-- STEP 5: Create RLS policy for public read access
-- ==========================================
drop policy if exists "Allow public read access to ats_companies" on public.ats_companies;
create policy "Allow public read access to ats_companies"
  on public.ats_companies for select
  using (true);

-- ==========================================
-- MIGRATION COMPLETE
-- ==========================================
-- Next: Insert ATS company configurations, then run: npm run sync:ats
-- 
-- Example insert:
-- insert into public.ats_companies (company_name, slug, ats_type, base_url, is_active)
-- values ('Supabase', 'supabase', 'greenhouse', 'https://api.greenhouse.io/v1/boards/supabase', true);

