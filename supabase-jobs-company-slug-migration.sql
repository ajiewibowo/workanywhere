-- ==========================================
-- Jobs Company Slug Migration
-- WorkAnywhere.pro - Add company_slug column to jobs table
-- ==========================================
-- 
-- RUN THIS IN SUPABASE SQL EDITOR
-- 
-- This migration will:
-- 1. Add company_slug column to jobs table
-- 2. Create index on company_slug
-- 3. Backfill existing data with slugified company names
-- ==========================================

-- ==========================================
-- STEP 1: Add company_slug column to jobs table
-- ==========================================
alter table public.jobs add column if not exists company_slug text;

-- ==========================================
-- STEP 2: Create index on company_slug for performance
-- ==========================================
create index if not exists jobs_company_slug_idx on public.jobs(company_slug);

-- ==========================================
-- STEP 3: Backfill company_slug from existing company names
-- ==========================================
-- Generate slug from company name:
-- - Convert to lowercase
-- - Replace non-alphanumeric characters with hyphens
-- - Remove leading/trailing hyphens
-- - Replace multiple consecutive hyphens with single hyphen
update public.jobs
set company_slug = lower(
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
)
where company_slug is null
  and company is not null
  and trim(company) != ''
  and trim(company) != 'Unknown Company';

-- ==========================================
-- STEP 4: Ensure companies table has slug column populated
-- ==========================================
-- Update companies table slugs if they're null
update public.companies
set slug = lower(
  regexp_replace(
    regexp_replace(
      regexp_replace(
        trim(name),
        '[^a-z0-9]+', '-', 'gi'
      ),
      '^-+|-+$', '', 'g'
    ),
    '-{2,}', '-', 'g'
  )
)
where slug is null
  and name is not null
  and trim(name) != '';

-- ==========================================
-- MIGRATION COMPLETE
-- ==========================================
-- Verify the migration:
-- - Check jobs with company_slug: select count(*) from jobs where company_slug is not null;
-- - Check companies with slug: select count(*) from companies where slug is not null;

