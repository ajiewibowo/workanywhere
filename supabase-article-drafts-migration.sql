-- ==========================================
-- Article Drafts Table Migration
-- WorkAnywhere.pro - Hybrid AI Publishing Engine
-- ==========================================
-- 
-- RUN THIS IN SUPABASE SQL EDITOR
-- 
-- This migration creates the article_drafts table for storing AI-generated drafts
-- before manual GPT-5 refinement
-- ==========================================

-- ==========================================
-- STEP 1: Enable UUID extension (if not already enabled)
-- ==========================================
create extension if not exists "uuid-ossp";

-- ==========================================
-- STEP 2: Create article_drafts table
-- ==========================================
create table if not exists public.article_drafts (
  id uuid primary key default uuid_generate_v4(),
  slug text unique not null,
  topic text not null,
  outline text not null,
  draft_md text,
  word_count integer,
  flesch numeric(5,2),
  created_at timestamptz default now(),
  status text default 'draft' check (status in ('draft', 'ready_for_gpt5', 'imported')),
  note text
);

-- ==========================================
-- STEP 3: Create indexes for article_drafts table
-- ==========================================
create index if not exists idx_article_drafts_slug on public.article_drafts(slug);
create index if not exists idx_article_drafts_topic on public.article_drafts(topic);
create index if not exists idx_article_drafts_status on public.article_drafts(status);
create index if not exists idx_article_drafts_created_at on public.article_drafts(created_at desc);

-- ==========================================
-- STEP 4: Enable Row Level Security for article_drafts
-- ==========================================
alter table public.article_drafts enable row level security;

-- ==========================================
-- STEP 5: Create RLS policies
-- ==========================================
-- Allow public read access (for preview dashboard)
drop policy if exists "Allow public read access to article_drafts" on public.article_drafts;
create policy "Allow public read access to article_drafts"
  on public.article_drafts
  for select
  using (true);

-- Allow service role full access (for API routes)
drop policy if exists "Allow service role full access to article_drafts" on public.article_drafts;
create policy "Allow service role full access to article_drafts"
  on public.article_drafts
  for all
  using (true)
  with check (true);

