-- ==========================================
-- Company Layer Migration
-- WorkAnywhere.pro - Companies Table Setup
-- ==========================================
-- 
-- RUN THIS IN SUPABASE SQL EDITOR
-- 
-- This migration will:
-- 1. Create the companies table
-- 2. Add company_id column to jobs table
-- 3. Create necessary indexes
-- 4. Set up RLS policies
-- ==========================================

-- ==========================================
-- STEP 1: Enable UUID extension (if not already enabled)
-- ==========================================
create extension if not exists "uuid-ossp";

-- ==========================================
-- STEP 2: Create companies table
-- ==========================================
create table if not exists public.companies (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  slug text unique not null,
  website_url text,
  careers_url text,
  logo_url text,
  description text,
  remote_policy text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- ==========================================
-- STEP 3: Create indexes for companies table
-- ==========================================
create index if not exists idx_companies_slug on public.companies(slug);
create index if not exists idx_companies_name on public.companies(name);

-- ==========================================
-- STEP 4: Add company_id foreign key to jobs table
-- ==========================================
-- First, check if column exists, if not add it
do $$
begin
  if not exists (
    select 1 from information_schema.columns 
    where table_schema = 'public' 
    and table_name = 'jobs' 
    and column_name = 'company_id'
  ) then
    alter table public.jobs 
    add column company_id uuid references public.companies(id) on delete set null;
    
    -- Create index for foreign key lookups
    create index if not exists idx_jobs_company_id on public.jobs(company_id);
  end if;
end $$;

-- ==========================================
-- STEP 5: Enable Row Level Security for companies
-- ==========================================
alter table public.companies enable row level security;

-- ==========================================
-- STEP 6: Create RLS policy for public read access
-- ==========================================
drop policy if exists "Allow public read access to companies" on public.companies;
create policy "Allow public read access to companies"
  on public.companies for select
  using (true);

-- ==========================================
-- MIGRATION COMPLETE
-- ==========================================
-- Next: Run the auto-seed script (see supabase-seed-companies.sql)

