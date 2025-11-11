-- ==========================================
-- Job Clicks Tracking Migration
-- WorkAnywhere.pro - Add job_clicks table for analytics
-- ==========================================
-- 
-- RUN THIS IN SUPABASE SQL EDITOR
-- 
-- This migration creates a table to track job apply clicks for analytics:
-- - Supabase internal analytics
-- - Plausible integration
-- - GA4 integration
-- ==========================================

-- ==========================================
-- STEP 1: Create job_clicks table
-- ==========================================
create table if not exists public.job_clicks (
  id uuid primary key default gen_random_uuid(),
  job_id uuid references public.jobs(id) on delete cascade,
  job_slug text not null,
  referrer text,
  user_agent text,
  clicked_at timestamptz not null default now()
);

-- ==========================================
-- STEP 2: Create indexes for performance
-- ==========================================
create index if not exists job_clicks_job_slug_idx on public.job_clicks (job_slug);
create index if not exists job_clicks_clicked_at_idx on public.job_clicks (clicked_at desc);
create index if not exists job_clicks_job_id_idx on public.job_clicks (job_id);

-- ==========================================
-- STEP 3: Enable Row Level Security (RLS)
-- ==========================================
alter table public.job_clicks enable row level security;

-- ==========================================
-- STEP 4: Create RLS policy for inserts (public can insert)
-- ==========================================
drop policy if exists "Allow public insert access to job_clicks" on public.job_clicks;
create policy "Allow public insert access to job_clicks"
  on public.job_clicks for insert
  with check (true);

-- ==========================================
-- STEP 5: Create RLS policy for reads (public can read)
-- ==========================================
drop policy if exists "Allow public read access to job_clicks" on public.job_clicks;
create policy "Allow public read access to job_clicks"
  on public.job_clicks for select
  using (true);

