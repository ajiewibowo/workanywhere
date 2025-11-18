-- ==========================================
-- Discord Job Feed Runs Migration
-- WorkAnywhere.pro - Discord Job Feed Run Logs
-- ==========================================
-- 
-- RUN THIS IN SUPABASE SQL EDITOR
-- 
-- This migration creates the discord_job_feed_runs table for logging
-- each run of the discord:all-jobs cron job, enabling daily performance reports.
-- ==========================================

-- ==========================================
-- STEP 1: Create discord_job_feed_runs table
-- ==========================================
create table if not exists public.discord_job_feed_runs (
  id uuid primary key default gen_random_uuid(),
  feed_name text not null,             -- contoh: 'all'
  run_at timestamptz not null default now(),
  jobs_found integer not null default 0,   -- berapa job yang ditemukan (result getNewJobsSince)
  jobs_posted integer not null default 0,  -- berapa yang benar2 berhasil dipost ke webhook
  errors integer not null default 0,       -- jumlah error saat post
  ok boolean not null default true,        -- true kalau no error
  last_posted_at timestamptz,             -- nilai last_posted_at setelah run ini (optional)
  created_at timestamptz not null default now()
);

-- ==========================================
-- STEP 2: Create indexes for performance
-- ==========================================
create index if not exists idx_discord_job_feed_runs_feed_name on public.discord_job_feed_runs(feed_name);
create index if not exists idx_discord_job_feed_runs_run_at on public.discord_job_feed_runs(run_at);

-- ==========================================
-- STEP 3: Enable Row Level Security
-- ==========================================
alter table public.discord_job_feed_runs enable row level security;

-- ==========================================
-- STEP 4: Create RLS policies
-- ==========================================
-- Allow service role to read/write (for cron scripts)
drop policy if exists "Allow service role full access" on public.discord_job_feed_runs;
create policy "Allow service role full access"
  on public.discord_job_feed_runs
  for all
  using (true)
  with check (true);

