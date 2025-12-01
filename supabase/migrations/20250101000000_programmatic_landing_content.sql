-- ==========================================
-- Add programmatic_landing_content table
-- WorkAnywhere.pro - AI Content Engine v2
-- ==========================================
--
-- This migration adds the programmatic_landing_content table for storing
-- AI-generated landing page content with quality metrics and metadata.
-- ==========================================

-- Create programmatic_landing_content table
create table if not exists public.programmatic_landing_content (
  slug text primary key,
  content_json jsonb not null,
  tier text not null check (tier in ('tier1', 'tier2', 'tier3', 'tier4')),
  quality_score smallint not null check (quality_score >= 0 and quality_score <= 100),
  hash text not null,
  word_count integer not null check (word_count >= 0),
  model text not null,
  source text not null check (source in ('ai', 'manual')),
  status text not null default 'active' check (status in ('active', 'archived', 'deprecated')),
  tokens_input integer,
  tokens_output integer,
  cost_cents_estimate integer,
  last_regen_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Add index for efficient queries by status
create index if not exists idx_programmatic_landing_content_status
  on public.programmatic_landing_content (status);

-- Add index for efficient queries by tier
create index if not exists idx_programmatic_landing_content_tier
  on public.programmatic_landing_content (tier);

-- Add comment for documentation
comment on table public.programmatic_landing_content is 'Stores AI-generated landing page content with quality metrics and metadata';

-- Add trigger to update updated_at timestamp
create or replace function update_programmatic_landing_content_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger trigger_programmatic_landing_content_updated_at
  before update on public.programmatic_landing_content
  for each row
  execute function update_programmatic_landing_content_updated_at();

