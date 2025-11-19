-- ==========================================
-- Clean Remotive Logos from Jobs Table
-- WorkAnywhere.pro - Remove broken Remotive logos
-- ==========================================
-- 
-- RUN THIS IN SUPABASE SQL EDITOR
-- 
-- This script:
-- 1. Removes broken Remotive logos from jobs.company_logo_url
-- 2. Syncs jobs logo from companies table where available
-- 
-- Idempotent: safe to run multiple times.
-- ==========================================

-- Step 1: Remove broken remotive logos from jobs
update jobs
set company_logo_url = null
where company_logo_url like 'https://remotive.com/%';

-- Step 2: Also check for company_logo field (if it exists)
update jobs
set company_logo = null
where company_logo like 'https://remotive.com/%';

-- Step 3: Sync jobs logo from companies table
-- This updates jobs.company_logo_url with companies.logo_url
-- Only for jobs that have a company_slug match and:
-- - jobs.company_logo_url is null OR
-- - jobs.company_logo_url is a Remotive URL (already cleaned above, but double-check)
update jobs j
set company_logo_url = c.logo_url
from companies c
where j.company_slug = c.slug
  and c.logo_url is not null
  and (j.company_logo_url is null or j.company_logo_url like 'https://remotive.com/%');

-- ==========================================
-- MIGRATION COMPLETE
-- ==========================================
-- After running this script:
-- 1. All Remotive logos are removed from jobs table
-- 2. Jobs are synced with companies.logo_url where available
-- 3. Frontend will use companies.logo_url as priority, then Google favicon fallback
-- ==========================================

