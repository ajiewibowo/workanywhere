-- ==========================================
-- Articles Table - Add Missing Columns
-- WorkAnywhere.pro - AI Blog Generator
-- ==========================================
-- 
-- RUN THIS IN SUPABASE SQL EDITOR
-- 
-- Adds: published (boolean), word_count (integer), flesch (numeric)
-- ==========================================

-- Add published column (defaults to false, but we'll set based on published_at)
alter table public.articles 
  add column if not exists published boolean default false;

-- Add word_count column
alter table public.articles 
  add column if not exists word_count integer;

-- Add flesch column (numeric for decimal scores)
alter table public.articles 
  add column if not exists flesch numeric(5,2);

-- Update existing rows: set published = true if published_at is not null
update public.articles 
  set published = true 
  where published_at is not null;

-- Create index on published for faster filtering
create index if not exists idx_articles_published on public.articles(published) 
  where published = true;

