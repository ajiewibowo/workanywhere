# Automatic Role Taxonomy Builder v1

Sistem otomatis untuk membangun skill signatures, mengklasifikasi role families, dan menghitung related roles berdasarkan skill overlap.

## 🎯 Tujuan

"Create auto-generated skill signatures → classify role → auto score related roles → save to pathways."

## 📁 File Structure

```
lib/programmatic/
├── skill-stats/
│   └── extract-skills.ts       # Ekstraksi skill dari job posts
├── taxonomy/
│   ├── classify-family.ts      # Klasifikasi role family
│   └── README.md               # Documentation (this file)
├── related/
│   └── auto-related.ts         # Auto-scoring related roles
├── enrichment/
│   └── enrich-taxonomy.ts      # Main orchestrator
└── utils/
    └── get-all-slugs.ts        # Utility to get all role slugs

cli/
├── build-skill-stats.ts        # Build skill stats for all roles
├── test-taxonomy-enrichment.ts # Test single role enrichment
└── enrich-all-taxonomy.ts      # Batch enrichment for all roles
```

## 🗄️ Database Schema

### Table: `role_skill_stats`

Stores skill statistics extracted from job posts for each role.

```sql
CREATE TABLE role_skill_stats (
  id BIGSERIAL PRIMARY KEY,
  slug TEXT NOT NULL,
  skill TEXT NOT NULL,
  count INTEGER NOT NULL,
  percentage DECIMAL(5,3) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(slug, skill)
);

CREATE INDEX idx_role_skill_stats_slug ON role_skill_stats(slug);
CREATE INDEX idx_role_skill_stats_skill ON role_skill_stats(skill);
```

### Table: `role_enriched` (existing, add new fields)

```sql
-- Add these fields to existing role_enriched table
ALTER TABLE role_enriched ADD COLUMN IF NOT EXISTS family TEXT;
ALTER TABLE role_enriched ADD COLUMN IF NOT EXISTS pathways JSONB;
```

Pathways format:
```json
[
  {
    "slug": "frontend-developer",
    "label": "Frontend Developer",
    "score": 85
  },
  {
    "slug": "react-developer",
    "label": "React Developer",
    "score": 78
  }
]
```

## 🚀 How It Works

### Step 1: Extract Skill Stats

**File:** [lib/programmatic/skill-stats/extract-skills.ts](../skill-stats/extract-skills.ts)

- Fetches job posts for a role using keyword clusters
- Counts skill frequency across all jobs
- Calculates percentage (count / total jobs)
- Returns top 20 skills sorted by frequency

**Example output:**
```typescript
[
  { skill: "react", count: 45, percentage: 0.75 },
  { skill: "typescript", count: 38, percentage: 0.633 },
  { skill: "node", count: 32, percentage: 0.533 }
]
```

### Step 2: Classify Role Family

**File:** [lib/programmatic/taxonomy/classify-family.ts](./classify-family.ts)

Uses skill-based rules to classify roles into families:

| Family | Signal Keywords |
|--------|----------------|
| engineering | python, node, react, aws, kubernetes, api, docker, git |
| data | sql, analytics, python, spark, etl, tableau |
| design | figma, ux, ui, wireframe, research, sketch |
| product | roadmap, stakeholder, agile, discovery, jira |
| marketing | seo, ads, google, content, growth, analytics |
| security | security, iam, pentest, threat, compliance |

**Fallback:** If no skill signals match, infers from role slug/title.

### Step 3: Build Auto Related Roles

**File:** [lib/programmatic/related/auto-related.ts](../related/auto-related.ts)

Uses **Jaccard similarity** to score role overlap:

```
score = |intersection(skillsA, skillsB)| / |union(skillsA, skillsB)|
```

**Example:**
- Role A skills: {react, typescript, node, css}
- Role B skills: {react, typescript, vue, javascript}
- Intersection: {react, typescript} = 2
- Union: {react, typescript, node, css, vue, javascript} = 6
- Score: 2/6 = 0.333 → 33%

Returns top 5 related roles sorted by score.

### Step 4: Save to Database

**File:** [lib/programmatic/enrichment/enrich-taxonomy.ts](../enrichment/enrich-taxonomy.ts)

Main orchestrator that:
1. Extracts and saves skill stats to `role_skill_stats`
2. Classifies role family
3. Builds related roles
4. Saves family + pathways to `role_enriched`

**Idempotent:** Safe to run multiple times, skips if no changes.

## 📋 Usage

### Test Single Role

```bash
pnpm tsx cli/test-taxonomy-enrichment.ts software-engineer
```

Output:
```
============================================================
Testing Taxonomy Enrichment
============================================================
Role: software-engineer
============================================================

[ENRICH_TAXONOMY] START software-engineer
[ENRICH_TAXONOMY][1/4] Extracting skill stats...
[SKILL_STATS][EXTRACT] software-engineer
[SKILL_STATS][RESULT] software-engineer 20 skills from 50 jobs
[SKILLS_OK] software-engineer 20 skills
[ENRICH_TAXONOMY][2/4] Classifying role family...
[ROLE_FAMILY][RESULT] software-engineer engineering (score: 8)
[ENRICH_TAXONOMY][3/4] Building related roles...
[RELATED_AUTO][RESULT] software-engineer 5 related roles (top score: 0.85)
[ENRICH_TAXONOMY][4/4] Saving to role_enriched...
[ENRICH_TAXONOMY][SUCCESS] software-engineer family=engineering, related=5

============================================================
✓ Enrichment complete!
============================================================
```

### Build Skill Stats Only

If you only need to populate the `role_skill_stats` table:

```bash
pnpm tsx cli/build-skill-stats.ts
```

### Batch Enrich All Roles

```bash
pnpm tsx cli/enrich-all-taxonomy.ts
```

This will process all 26 programmatic roles and update the database.

## 🔧 Configuration

### Environment Variables

```env
NEXT_PUBLIC_SUPABASE_URL=https://...
SUPABASE_SERVICE_ROLE_KEY=...
```

### Customizing Family Rules

Edit [classify-family.ts](./classify-family.ts) to add/modify family rules:

```typescript
const FAMILY_RULES = [
  { family: "engineering", signals: ["python", "node", "react", ...] },
  { family: "data", signals: ["sql", "analytics", ...] },
  // Add more families...
];
```

### Adjusting Related Roles Limit

Change the limit in [enrich-taxonomy.ts](../enrichment/enrich-taxonomy.ts):

```typescript
const related = await buildAutoRelatedRoles(slug, 5); // Change 5 to desired limit
```

## ✅ QA Checklist

- [ ] Database tables created (`role_skill_stats`, updated `role_enriched`)
- [ ] Test single role: `pnpm tsx cli/test-taxonomy-enrichment.ts software-engineer`
- [ ] Verify skill stats in Supabase: `SELECT * FROM role_skill_stats WHERE slug='software-engineer'`
- [ ] Verify family classification: `SELECT slug, family FROM role_enriched`
- [ ] Verify related roles: `SELECT slug, pathways FROM role_enriched`
- [ ] Batch process all roles: `pnpm tsx cli/enrich-all-taxonomy.ts`
- [ ] Check UI on role page: Related Roles section should show auto-generated roles

## 🎨 Integration with UI

The enriched data is consumed by [lib/roles/get-role-insights-data.ts](../../roles/get-role-insights-data.ts):

```typescript
const { data: enriched } = await supabaseAdmin
  .from("role_enriched")
  .select("family, pathways")
  .eq("slug", normalizedSlug)
  .maybeSingle();

return {
  // ... other fields
  family: enriched?.family ?? "general",
  pathways: enriched?.pathways ?? [],
};
```

Display in [app/remote-jobs/[slug]/components/insights-ui/RelatedRolesInsights.tsx](../../../../app/remote-jobs/[slug]/components/insights-ui/RelatedRolesInsights.tsx).

## 🚨 Important Notes

- **Server-only:** All files are server-side only
- **No global refactor:** Limited to 5 files as per constraints
- **Safe folder:** All files in `lib/programmatic/*` and `cli/*`
- **Idempotent:** Safe to re-run, won't duplicate data
- **No LLM calls:** Pure data processing, no API costs

## 📊 Performance

- Single role enrichment: ~2-5 seconds
- Batch enrichment (26 roles): ~60-120 seconds
- Skill stats extraction scales with number of jobs (100 jobs per role)

## 🔮 Future Enhancements

1. Add seniority classification (junior/mid/senior)
2. Add location-based insights (US/EU/APAC role differences)
3. Add time-based trends (skill popularity over time)
4. Add salary correlation with skills
5. Add company-specific insights
