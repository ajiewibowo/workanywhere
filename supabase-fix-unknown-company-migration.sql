-- ==========================================
-- Fix Unknown Company Issue - Data Migration
-- WorkAnywhere.pro
-- ==========================================
--
-- This migration fixes jobs that are incorrectly linked to "Unknown Company"
-- when they actually have valid company names in jobs.company and jobs.company_slug.
--
-- Steps:
-- 1. Find the Unknown Company ID
-- 2. Create missing companies from jobs data
-- 3. Update jobs to point to correct companies
--
-- SAFE TO RUN MULTIPLE TIMES (idempotent)
-- ==========================================

DO $$
DECLARE
  unknown_company_id uuid;
  companies_created int := 0;
  jobs_updated int := 0;
BEGIN
  -- ==========================================
  -- STEP 1: Get Unknown Company ID
  -- ==========================================
  SELECT id INTO unknown_company_id
  FROM companies
  WHERE slug = 'unknown-company'
  LIMIT 1;

  IF unknown_company_id IS NULL THEN
    RAISE NOTICE 'Unknown Company not found in database. Migration not needed.';
    RETURN;
  END IF;

  RAISE NOTICE 'Unknown Company ID: %', unknown_company_id;

  -- ==========================================
  -- STEP 2: Create missing companies from jobs
  -- ==========================================
  -- Insert companies for all jobs currently pointing to Unknown Company
  -- that have valid company names and slugs

  WITH companies_to_create AS (
    SELECT DISTINCT
      j.company as name,
      j.company_slug as slug,
      MIN(j.company_logo) as logo_url  -- Take first non-null logo if available
    FROM jobs j
    WHERE j.company_id = unknown_company_id
      AND j.company IS NOT NULL
      AND j.company != ''
      AND LOWER(TRIM(j.company)) != 'unknown company'
      AND j.company_slug IS NOT NULL
      AND j.company_slug != ''
      AND j.company_slug != 'unknown-company'
    GROUP BY j.company, j.company_slug
  )
  INSERT INTO companies (name, slug, logo_url, created_at, updated_at)
  SELECT
    name,
    slug,
    logo_url,
    NOW(),
    NOW()
  FROM companies_to_create
  ON CONFLICT (slug) DO NOTHING;  -- Skip if company already exists

  GET DIAGNOSTICS companies_created = ROW_COUNT;
  RAISE NOTICE 'Created % new companies', companies_created;

  -- ==========================================
  -- STEP 3: Update jobs to point to correct companies
  -- ==========================================
  -- Link jobs to their correct companies based on company_slug match

  WITH job_updates AS (
    UPDATE jobs j
    SET
      company_id = c.id,
      updated_at = NOW()
    FROM companies c
    WHERE j.company_id = unknown_company_id
      AND j.company_slug = c.slug
      AND j.company IS NOT NULL
      AND j.company != ''
      AND LOWER(TRIM(j.company)) != 'unknown company'
      AND j.company_slug IS NOT NULL
      AND j.company_slug != ''
      AND j.company_slug != 'unknown-company'
    RETURNING j.id
  )
  SELECT COUNT(*) INTO jobs_updated FROM job_updates;

  RAISE NOTICE 'Updated % jobs to correct companies', jobs_updated;

  -- ==========================================
  -- STEP 4: Report remaining Unknown Company jobs
  -- ==========================================
  DECLARE
    remaining_unknown_jobs int;
  BEGIN
    SELECT COUNT(*) INTO remaining_unknown_jobs
    FROM jobs
    WHERE company_id = unknown_company_id;

    RAISE NOTICE '% jobs still linked to Unknown Company (likely legitimate)', remaining_unknown_jobs;
  END;

  -- ==========================================
  -- Migration Summary
  -- ==========================================
  RAISE NOTICE '===========================================';
  RAISE NOTICE 'Migration completed successfully:';
  RAISE NOTICE '  - Companies created: %', companies_created;
  RAISE NOTICE '  - Jobs updated: %', jobs_updated;
  RAISE NOTICE '===========================================';

END $$;

-- ==========================================
-- VERIFICATION QUERIES (run separately to check results)
-- ==========================================

-- Check how many jobs still point to Unknown Company
-- SELECT COUNT(*) as remaining_unknown_jobs
-- FROM jobs j
-- JOIN companies c ON j.company_id = c.id
-- WHERE c.slug = 'unknown-company';

-- Sample jobs that were fixed
-- SELECT
--   j.title,
--   j.company as job_company_name,
--   j.company_slug as job_company_slug,
--   c.name as linked_company_name,
--   c.slug as linked_company_slug
-- FROM jobs j
-- JOIN companies c ON j.company_id = c.id
-- WHERE j.source IN ('remotive', 'remoteok', 'wwr')
--   AND c.slug != 'unknown-company'
-- LIMIT 20;
