-- ==========================================
-- Add social_post_queue table for LinkedIn posting
-- WorkAnywhere.pro - Social Media Automation
-- ==========================================
--
-- This migration adds the social_post_queue table for managing
-- social media posts (LinkedIn, Twitter) via Buffer integration
-- ==========================================

-- Create social_post_queue table
create table if not exists public.social_post_queue (
  id uuid primary key default gen_random_uuid(),
  platform text not null check (platform in ('linkedin', 'twitter')),
  content text not null,
  scheduled_for timestamptz not null,
  status text not null check (status in ('pending', 'sent', 'failed')) default 'pending',
  buffer_update_id text,
  error text,
  created_at timestamptz not null default now()
);

-- Add index for efficient worker queries
create index if not exists idx_social_post_queue_platform_status_scheduled_for
  on public.social_post_queue (platform, status, scheduled_for);

-- Add comment for documentation
comment on table public.social_post_queue is 'Queue for social media posts to be sent via Buffer API';
