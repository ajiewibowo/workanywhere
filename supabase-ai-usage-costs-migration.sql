-- ==========================================
-- AI Usage Costs Migration
-- WorkAnywhere.pro - Track AI usage costs per job/company
-- ==========================================
-- 
-- RUN THIS IN SUPABASE SQL EDITOR
-- 
-- This migration creates a table to track AI usage costs:
-- - Provider used (openai/deepseek)
-- - Model used
-- - Input/output tokens
-- - Cost per record
-- - Record ID (job_id or company_id)
-- - Record type (job/company)
-- - Script name
-- - Timestamp
-- ==========================================

create table if not exists public.ai_usage_costs (
  id uuid default uuid_generate_v4() primary key,
  provider text not null,
  model text not null,
  input_tokens int not null,
  output_tokens int not null,
  total_tokens int not null,
  cost_usd numeric(10,6) not null,
  record_id uuid,
  record_type text not null, -- 'job' or 'company'
  script_name text not null,
  used_fallback boolean default false, -- true if fallback provider was used
  created_at timestamptz default now()
);

-- Create index for faster queries by date
create index if not exists idx_ai_usage_costs_created_at 
  on public.ai_usage_costs(created_at desc);

-- Create index for filtering by script name
create index if not exists idx_ai_usage_costs_script_name 
  on public.ai_usage_costs(script_name);

-- Create index for filtering by record type and ID
create index if not exists idx_ai_usage_costs_record 
  on public.ai_usage_costs(record_type, record_id);

-- Create index for filtering by provider
create index if not exists idx_ai_usage_costs_provider 
  on public.ai_usage_costs(provider);

-- Add used_fallback column if it doesn't exist (for existing tables)
alter table public.ai_usage_costs 
  add column if not exists used_fallback boolean default false;

-- Create index for filtering by fallback usage
create index if not exists idx_ai_usage_costs_fallback 
  on public.ai_usage_costs(used_fallback);

-- ==========================================
-- MIGRATION COMPLETE
-- ==========================================
-- You can now query usage costs:
--   select * from public.ai_usage_costs order by created_at desc;
-- 
-- Or view summary by script:
--   select script_name, 
--          provider,
--          count(*) as total_records,
--          sum(cost_usd) as total_cost
--   from public.ai_usage_costs 
--   group by script_name, provider;
-- 
-- Or compare costs between providers:
--   select provider,
--          sum(cost_usd) as total_cost,
--          count(*) as record_count,
--          avg(cost_usd) as avg_cost_per_record
--   from public.ai_usage_costs
--   group by provider;

