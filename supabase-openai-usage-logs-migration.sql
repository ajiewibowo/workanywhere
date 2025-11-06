-- ==========================================
-- OpenAI Usage Logs Migration
-- WorkAnywhere.pro - Track OpenAI API usage and costs
-- ==========================================
-- 
-- RUN THIS IN SUPABASE SQL EDITOR
-- 
-- This migration creates a table to track OpenAI API usage:
-- - Model used
-- - Input/output tokens
-- - Estimated cost
-- - Number of enriched records
-- - Script name (enrich-companies or enrich-jobs)
-- - Timestamp
-- ==========================================

create table if not exists public.openai_usage_logs (
  id uuid default uuid_generate_v4() primary key,
  model text not null,
  total_input_tokens int not null,
  total_output_tokens int not null,
  total_cost_usd numeric(10,5) not null,
  enriched_count int not null,
  script_name text not null,
  created_at timestamptz default now()
);

-- Create index for faster queries by date
create index if not exists idx_openai_usage_logs_created_at 
  on public.openai_usage_logs(created_at desc);

-- Create index for filtering by script name
create index if not exists idx_openai_usage_logs_script_name 
  on public.openai_usage_logs(script_name);

-- ==========================================
-- MIGRATION COMPLETE
-- ==========================================
-- You can now query usage logs:
--   select * from public.openai_usage_logs order by created_at desc;
-- 
-- Or view summary by script:
--   select script_name, 
--          sum(enriched_count) as total_enriched,
--          sum(total_cost_usd) as total_cost
--   from public.openai_usage_logs 
--   group by script_name;

