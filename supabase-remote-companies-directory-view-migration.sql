-- ==========================================
-- Remote Companies Directory View Migration
-- WorkAnywhere.pro - SEO-Optimized Company Directory
-- ==========================================
--
-- RUN THIS IN SUPABASE SQL EDITOR
--
-- This migration creates the remote_companies_directory view that:
-- 1. Shows ALL remote-friendly companies (SEO mode by default)
-- 2. Includes companies with 0 open jobs
-- 3. Includes companies with paused hiring status
-- 4. Uses LEFT JOIN to company_insights (not INNER JOIN)
-- 5. Adds "actively_hiring" computed column for optional filtering
-- ==========================================

CREATE OR REPLACE VIEW remote_companies_directory AS
SELECT
  c.id,
  c.name,
  c.slug,
  c.website_url,
  c.domain,
  c.logo_url,
  c.remote_policy,
  c.industry,
  c.team_size,

  COALESCE(ci.total_open_positions, 0) AS total_open_positions,
  ci.remote_level,
  ci.hiring_status,
  ci.recent_job_count_7d,
  ci.recent_job_count_30d,
  ci.last_job_posted_at,

  CASE
    WHEN COALESCE(ci.total_open_positions, 0) > 0
         AND ci.hiring_status IN ('active','steady','quiet')
      THEN TRUE
    ELSE FALSE
  END AS actively_hiring

FROM companies c
LEFT JOIN company_insights ci ON c.id = ci.company_id

WHERE
  COALESCE(c.remote_policy, 'remote_friendly') NOT IN (
    'onsite_only',
    'office_first',
    'in_office_only'
  )

ORDER BY
  COALESCE(ci.total_open_positions, 0) DESC,
  c.name ASC;

-- ==========================================
-- MIGRATION COMPLETE
-- ==========================================
-- Next steps:
-- 1. Update TypeScript types to include actively_hiring: boolean
-- 2. Update /companies page to support ?active=1 filter
-- 3. Add UI toggle for "Actively hiring only"
-- ==========================================
