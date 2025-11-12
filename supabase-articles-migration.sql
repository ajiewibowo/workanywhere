-- ==========================================
-- Articles Table Migration
-- WorkAnywhere.pro - AI Blog Generator Articles Table
-- ==========================================
-- 
-- RUN THIS IN SUPABASE SQL EDITOR
-- 
-- This migration creates the articles table for storing AI-generated blog posts
-- ==========================================

-- ==========================================
-- STEP 1: Enable UUID extension (if not already enabled)
-- ==========================================
create extension if not exists "uuid-ossp";

-- ==========================================
-- STEP 2: Create articles table
-- ==========================================
create table if not exists public.articles (
  id uuid primary key default uuid_generate_v4(),
  slug text unique not null,
  title text not null,
  excerpt text not null,
  content_md text not null,
  keywords text[] default '{}',
  topic text,
  source_job_ids uuid[] default '{}',
  quality jsonb,
  published_at timestamptz,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- ==========================================
-- STEP 3: Create indexes for articles table
-- ==========================================
create index if not exists idx_articles_slug on public.articles(slug);
create index if not exists idx_articles_published_at on public.articles(published_at desc);
create index if not exists idx_articles_topic on public.articles(topic);
create index if not exists idx_articles_created_at on public.articles(created_at desc);

-- ==========================================
-- STEP 4: Enable Row Level Security for articles
-- ==========================================
alter table public.articles enable row level security;

-- ==========================================
-- STEP 5: Create RLS policies
-- ==========================================
-- Allow public read access to published articles
drop policy if exists "Allow public read access to articles" on public.articles;
create policy "Allow public read access to articles"
  on public.articles for select
  using (published_at is not null);

-- Allow service role full access (for cron jobs)
drop policy if exists "Allow service role full access to articles" on public.articles;
create policy "Allow service role full access to articles"
  on public.articles for all
  using (true)
  with check (true);

