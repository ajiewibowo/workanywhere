-- ==========================================
-- Company Insights Migration
-- WorkAnywhere.pro - Company Pages 2.0 Phase 1
-- ==========================================
-- 
-- RUN THIS IN SUPABASE SQL EDITOR
-- 
-- This migration creates the company_insights table to store aggregated
-- insights per company for enhanced company detail pages.
-- ==========================================

-- ==========================================
-- STEP 1: Enable UUID extension (if not already enabled)
-- ==========================================
create extension if not exists "uuid-ossp";

-- ==========================================
-- STEP 2: Create company_insights table
-- ==========================================
create table if not exists public.company_insights (
  company_id uuid primary key references public.companies(id) on delete cascade,

  -- 1) Remote level badge
  remote_level text check (remote_level in (
    'remote_first',
    'remote_friendly',
    'hybrid',
    'office_first',
    'unknown'
  )) default 'unknown',

  -- 2) Hiring regions & timezones
  hiring_regions text[] default '{}', -- ex: '{north_america,europe}'
  core_timezones text,                -- ex: 'UTC-8 to UTC+2'

  -- 3) Role mix / job families (percentage breakdown)
  role_mix jsonb default '[]'::jsonb,
  /*
    Example:
    [
      { "key": "engineering", "label": "Engineering", "percent": 42, "count": 212 },
      { "key": "product",     "label": "Product & Design", "percent": 18, "count": 90 },
      { "key": "sales_cs",    "label": "Sales & Customer", "percent": 20, "count": 100 }
    ]
  */

  -- 4) Skills / tools snapshot
  skills_snapshot text[] default '{}', -- top skills/keywords

  -- 5) Hiring activity
  last_job_posted_at timestamptz,
  recent_job_count_7d  integer default 0,
  recent_job_count_30d integer default 0,
  hiring_status text check (hiring_status in (
    'active',
    'steady',
    'quiet',
    'paused',
    'unknown'
  )) default 'unknown',

  total_open_positions integer default 0,

  updated_at timestamptz not null default now()
);

-- ==========================================
-- STEP 3: Create indexes for company_insights table
-- ==========================================
create index if not exists idx_company_insights_company_id on public.company_insights(company_id);
create index if not exists idx_company_insights_updated_at on public.company_insights(updated_at desc);

-- ==========================================
-- STEP 4: Enable Row Level Security for company_insights
-- ==========================================
alter table public.company_insights enable row level security;

-- ==========================================
-- STEP 5: Create RLS policy for public read access
-- ==========================================
drop policy if exists "Allow public read access to company_insights" on public.company_insights;
create policy "Allow public read access to company_insights"
  on public.company_insights for select
  using (true);

-- ==========================================
-- MIGRATION COMPLETE
-- ==========================================
-- Next: Populate company_insights via cron/enrichment scripts (Phase 2)

