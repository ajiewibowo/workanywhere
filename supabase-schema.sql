-- WorkAnywhere.pro Database Schema
-- Run this SQL in your Supabase SQL Editor

create table if not exists jobs (
  id uuid default gen_random_uuid() primary key,
  title text not null,
  company text not null,
  location text not null,
  remote_type text,
  employment_type text,
  salary text,
  source text not null,
  source_url text not null,
  apply_url text not null,
  posted_at timestamp with time zone not null,
  scraped_at timestamp with time zone,
  checksum text unique not null,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

-- Indexes for performance
create index if not exists idx_jobs_posted_at on jobs(posted_at desc);
create index if not exists idx_jobs_checksum on jobs(checksum);
create index if not exists idx_jobs_source on jobs(source);

-- Enable Row Level Security (optional - all data is public)
alter table jobs enable row level security;

-- Create a policy that allows everyone to read jobs
-- Drop first if it exists to make script idempotent
drop policy if exists "Allow public read access to jobs" on jobs;
create policy "Allow public read access to jobs"
  on jobs for select
  using (true);

