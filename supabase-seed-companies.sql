-- ==========================================
-- Auto-Seed Companies from Jobs
-- WorkAnywhere.pro - Companies Auto-Seed Script
-- ==========================================
-- 
-- RUN THIS IN SUPABASE SQL EDITOR AFTER RUNNING
-- supabase-companies-migration.sql
-- 
-- This script will:
-- 1. Extract distinct company names from jobs table
-- 2. Insert them into companies table with generated slugs
-- 3. Update jobs.company_id to link to the correct company
-- ==========================================

-- ==========================================
-- STEP 1: Insert distinct companies from jobs
-- ==========================================
-- This query extracts unique company names and creates slugs
-- Slug generation matches the logic in lib/slug.ts:
-- - Convert to lowercase
-- - Replace non-alphanumeric characters with hyphens
-- - Remove leading/trailing hyphens
-- - Replace multiple consecutive hyphens with single hyphen
-- Uses ON CONFLICT to handle duplicates gracefully
insert into public.companies (name, slug)
select distinct
  trim(company) as name,
  lower(
    regexp_replace(
      regexp_replace(
        regexp_replace(
          trim(company),
          '[^a-z0-9]+', '-', 'gi'
        ),
        '^-+|-+$', '', 'g'
      ),
      '-{2,}', '-', 'g'
    )
  ) as slug
from public.jobs
where 
  company is not null 
  and trim(company) != ''
  and trim(company) != 'Unknown Company'
  and lower(
    regexp_replace(
      regexp_replace(
        regexp_replace(
          trim(company),
          '[^a-z0-9]+', '-', 'gi'
        ),
        '^-+|-+$', '', 'g'
      ),
      '-{2,}', '-', 'g'
    )
  ) != ''
-- Handle conflicts: if slug already exists, skip
on conflict (slug) do nothing;

-- ==========================================
-- STEP 2: Update jobs.company_id with matching companies
-- ==========================================
-- This query matches jobs.company to companies.name
-- and sets jobs.company_id to the corresponding company id
update public.jobs j
set company_id = c.id
from public.companies c
where 
  j.company_id is null
  and trim(j.company) = trim(c.name)
  and j.company is not null
  and trim(j.company) != ''
  and trim(j.company) != 'Unknown Company';

-- ==========================================
-- OPTIONAL: Verify the results
-- ==========================================
-- Uncomment these queries to check the results:

-- Check how many companies were created:
-- select count(*) as total_companies from public.companies;

-- Check how many jobs were linked:
-- select count(*) as linked_jobs from public.jobs where company_id is not null;

-- Check companies with job counts:
-- select 
--   c.name,
--   c.slug,
--   count(j.id) as job_count
-- from public.companies c
-- left join public.jobs j on j.company_id = c.id
-- group by c.id, c.name, c.slug
-- order by job_count desc
-- limit 20;

-- ==========================================
-- SEEDING COMPLETE
-- ==========================================
-- Companies have been created and jobs have been linked.
-- You can now access companies via /companies endpoint.

