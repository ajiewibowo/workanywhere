-- Migration: Create pending_job_posts table
-- This table stores job posting data before payment is completed
-- Data is saved immediately when form is submitted, ensuring no data loss

create table pending_job_posts (
  id uuid primary key default gen_random_uuid(),
  stripe_session_id text,
  stripe_payment_status text default 'unpaid',
  company_name text not null,
  job_title text not null,
  tags text,
  job_description text,
  apply_url text not null,
  company_email text not null,
  highlight boolean default false,
  receive_by_email boolean default true,
  amount integer default 0,
  created_at timestamptz default now()
);

-- Create index on stripe_session_id for faster lookups
create index idx_pending_job_posts_stripe_session_id on pending_job_posts(stripe_session_id);

-- Create index on stripe_payment_status for filtering
create index idx_pending_job_posts_payment_status on pending_job_posts(stripe_payment_status);

-- Create index on created_at for sorting
create index idx_pending_job_posts_created_at on pending_job_posts(created_at desc);

