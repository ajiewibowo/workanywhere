-- Migration: Role Taxonomy Builder v1
-- Purpose: Create tables for automatic role taxonomy (skills, family, related roles)

-- =====================================================
-- Table: role_skill_stats
-- =====================================================
-- Stores skill statistics extracted from job posts for each role.
-- Each row represents a skill for a specific role with its frequency.

CREATE TABLE IF NOT EXISTS role_skill_stats (
  id BIGSERIAL PRIMARY KEY,
  slug TEXT NOT NULL,
  skill TEXT NOT NULL,
  count INTEGER NOT NULL,
  percentage DECIMAL(5,3) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(slug, skill)
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_role_skill_stats_slug ON role_skill_stats(slug);
CREATE INDEX IF NOT EXISTS idx_role_skill_stats_skill ON role_skill_stats(skill);

-- =====================================================
-- Table: role_enriched (alter existing table)
-- =====================================================
-- Add new columns for taxonomy data to existing role_enriched table

ALTER TABLE role_enriched
  ADD COLUMN IF NOT EXISTS family TEXT,
  ADD COLUMN IF NOT EXISTS pathways JSONB;

-- Create index on family for filtering
CREATE INDEX IF NOT EXISTS idx_role_enriched_family ON role_enriched(family);

-- =====================================================
-- Comments for documentation
-- =====================================================

COMMENT ON TABLE role_skill_stats IS
  'Stores skill frequency statistics for each programmatic role, extracted from job posts';

COMMENT ON COLUMN role_skill_stats.slug IS
  'Role slug (e.g., "software-engineer")';

COMMENT ON COLUMN role_skill_stats.skill IS
  'Skill name (lowercase, e.g., "react", "python")';

COMMENT ON COLUMN role_skill_stats.count IS
  'Number of job posts mentioning this skill';

COMMENT ON COLUMN role_skill_stats.percentage IS
  'Percentage of jobs mentioning this skill (count / total_jobs)';

COMMENT ON COLUMN role_enriched.family IS
  'Role family classification (engineering, data, design, product, marketing, security, general)';

COMMENT ON COLUMN role_enriched.pathways IS
  'Auto-generated related roles with similarity scores, format: [{"slug": "...", "label": "...", "score": 85}]';

-- =====================================================
-- Sample Queries
-- =====================================================

-- Get all skills for a role
-- SELECT * FROM role_skill_stats WHERE slug = 'software-engineer' ORDER BY count DESC;

-- Get roles by family
-- SELECT slug, family FROM role_enriched WHERE family = 'engineering';

-- Get related roles for a specific role
-- SELECT slug, pathways FROM role_enriched WHERE slug = 'software-engineer';

-- Find roles that use a specific skill
-- SELECT DISTINCT slug FROM role_skill_stats WHERE skill = 'react' ORDER BY count DESC;

-- Get top 10 most common skills across all roles
-- SELECT skill, SUM(count) as total_count FROM role_skill_stats GROUP BY skill ORDER BY total_count DESC LIMIT 10;
