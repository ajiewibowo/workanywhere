-- ==========================================
-- Discord Job Feeds Migration
-- WorkAnywhere.pro - Discord Job Feed System
-- ==========================================
-- 
-- RUN THIS IN SUPABASE SQL EDITOR
-- 
-- This migration creates the discord_job_feeds table for managing
-- Discord webhook feeds that post new jobs automatically.
-- ==========================================

-- ==========================================
-- STEP 1: Create discord_job_feeds table
-- ==========================================
create table if not exists public.discord_job_feeds (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,         -- contoh: 'all'
  webhook_url text not null,
  last_posted_at timestamptz,        -- sampai job posted_at berapa sudah dikirim
  is_enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ==========================================
-- STEP 2: Create indexes for performance
-- ==========================================
create index if not exists idx_discord_job_feeds_name on public.discord_job_feeds(name);
create index if not exists idx_discord_job_feeds_is_enabled on public.discord_job_feeds(is_enabled);

-- ==========================================
-- STEP 3: Enable Row Level Security
-- ==========================================
alter table public.discord_job_feeds enable row level security;

-- ==========================================
-- STEP 4: Create RLS policies
-- ==========================================
-- Allow service role to read/write (for cron scripts)
drop policy if exists "Allow service role full access" on public.discord_job_feeds;
create policy "Allow service role full access"
  on public.discord_job_feeds
  for all
  using (true)
  with check (true);

-- ==========================================
-- STEP 5: Create updated_at trigger (manual update)
-- ==========================================
-- Note: If trigger_set_timestamp() function exists, use it.
-- Otherwise, rely on manual updated_at updates in application code.
-- 
-- To enable automatic updated_at trigger, run:
-- 
-- create or replace function trigger_set_timestamp()
-- returns trigger as $$
-- begin
--   new.updated_at = now();
--   return new;
-- end;
-- $$ language plpgsql;
--
-- create trigger set_timestamp
-- before update on public.discord_job_feeds
-- for each row
-- execute procedure trigger_set_timestamp();

