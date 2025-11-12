-- ==========================================
-- Articles Table - Add Token & Cost Columns
-- WorkAnywhere.pro - AI Blog Generator
-- ==========================================
-- 
-- RUN THIS IN SUPABASE SQL EDITOR
-- 
-- Adds: prompt_tokens, completion_tokens, total_tokens, cost_usd
-- ==========================================

-- Add token columns
alter table public.articles 
  add column if not exists prompt_tokens integer;

alter table public.articles 
  add column if not exists completion_tokens integer;

alter table public.articles 
  add column if not exists total_tokens integer;

-- Add cost column (numeric for decimal precision)
alter table public.articles 
  add column if not exists cost_usd numeric(10,6);

-- Create index on cost_usd for analytics queries
create index if not exists idx_articles_cost_usd on public.articles(cost_usd desc) 
  where cost_usd is not null;

