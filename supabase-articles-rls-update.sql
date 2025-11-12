-- ==========================================
-- Articles Table - RLS Policy Update
-- WorkAnywhere.pro - AI Blog Generator
-- ==========================================
--
-- RUN THIS IN SUPABASE SQL EDITOR
--
-- Updates RLS policies to allow public read for all articles
-- (not just published ones) for preview functionality
-- ==========================================

-- Enable RLS if not already enabled
alter table public.articles enable row level security;

-- Drop old policies
drop policy if exists "Allow public read access to articles" on public.articles;
drop policy if exists "Allow service role full access to articles" on public.articles;

-- Public read access (allow all articles for preview functionality)
create policy "articles public read"
  on public.articles
  for select
  using (true);

-- Service role full access (for API routes)
create policy "articles service role all"
  on public.articles
  for all
  using (true)
  with check (true);
