# SEO Architecture Audit Report
## WorkAnywhere.pro Route Sections

**Date:** 2025-01-XX  
**Purpose:** Factual audit of current SEO architecture for `/remote-jobs/*`, `/guides/*`, `/definitions/*`, and `/tools/*` routes.

---

## 1. `/remote-jobs/*`

### A) Purpose / Intent
- **Primary Intent:** Career discovery and job aggregation
- **User Journey:** Users browse remote jobs by role, skill, or category
- **Content Type:** Hybrid system combining:
  - **Role pages** (e.g., `/remote-jobs/software-engineer`) - Programmatic role landing pages with insights
  - **Skill/Category pages** (e.g., `/remote-jobs/javascript`, `/remote-jobs/developer`) - Job aggregation pages filtered by skill/category
  - **Keyword pages** (e.g., `/remote-jobs/remote-react-developer-jobs`) - Long-tail keyword variations (currently NOINDEX)

### B) Page Types

**1. Index Page:** `/remote-jobs`
- **Type:** Static (force-static)
- **Structure:** Hub page listing categories and popular roles
- **Slug:** Root level, no dynamic params

**2. Role Pages:** `/remote-jobs/[slug]`
- **Type:** Dynamic (ISR with 30min revalidate)
- **Slug Structure:** Single slug parameter
- **Examples:** `software-engineer`, `product-manager`, `customer-support`
- **Guard Logic:** Must exist in `CANONICAL_ROLE_SLUG_SET` (from `roles.config.ts`)
- **Rendering:** Hybrid layout with:
  - Role insights data (if available)
  - SEO blocks from slot engine (DB-driven)
  - Enriched role content (from `role_enriched` table)
  - JSON-LD structured data

**3. Skill/Category Pages:** `/remote-jobs/[slug]`
- **Type:** Dynamic (ISR with 30min revalidate)
- **Slug Structure:** Single slug parameter
- **Examples:** `javascript`, `react`, `developer`, `marketing`
- **Guard Logic:** Must exist in `SKILL_CATEGORY_SLUG_SET` (from `remoteJobsConfig.ts`)
- **Rendering:** Job aggregation layout (`RemoteJobsCategoryRootPage`)
- **Pagination:** Supported via `/remote-jobs/[slug]/page/[page]`

**4. Keyword Pages:** `/remote-jobs/[slug]`
- **Type:** Dynamic (ISR with 30min revalidate)
- **Slug Structure:** Single slug parameter matching `KEYWORDS_WAVE_1` entries
- **Examples:** `remote-react-developer-jobs`, `remote-nodejs-developer-jobs`
- **Rendering:** `KeywordRoleTemplate` wrapper (reuses `RoleTemplatePremium`)
- **SEO Status:** NOINDEX by default (meta tag: `noindex, follow`)

**5. Pagination Pages:** `/remote-jobs/[slug]/page/[page]`
- **Type:** Dynamic
- **Slug Structure:** Two params: `[slug]` and `[page]`
- **Guard Logic:** Only allowed for skill/category slugs (`SKILL_CATEGORY_SLUG_SET`)
- **Behavior:** Page 1 redirects to `/remote-jobs/[slug]` (canonical)
- **Canonical:** Page 1 canonical points to non-paginated URL

### C) Source of Truth

**Role Slugs:**
- **Source:** `lib/programmatic/data/roles.config.ts`
- **Type:** Manual TypeScript config file
- **Export:** `CANONICAL_ROLE_SLUG_SET` (Set of ~40+ role slugs)
- **Approval:** Manual code changes required
- **Examples:** `software-engineer`, `product-manager`, `frontend-developer`

**Skill/Category Slugs:**
- **Source:** `lib/remoteJobsConfig.ts`
- **Type:** Manual TypeScript config array (`remoteJobsConfig`)
- **Export:** `SKILL_CATEGORY_SLUG_SET` (Set of all slugs from config)
- **Approval:** Manual code changes required
- **Fallback:** `getRemoteJobsConfigOrFallback()` creates fallback config if slug not found (auto-generates label from slug)
- **Count:** ~30 skills + ~15 categories = ~45 total slugs

**Keyword Slugs:**
- **Source:** `lib/programmatic/data/keywords-wave1.ts`
- **Type:** Manual TypeScript config array (`KEYWORDS_WAVE_1`)
- **Count:** ~150 keyword entries
- **Approval:** Manual code changes required
- **Mapping:** Each keyword maps to a `canonicalRole` (e.g., `remote-react-developer-jobs` → `software-engineer`)

**Role Content (Enriched Data):**
- **Source:** Database table `role_enriched` (Supabase)
- **Fields:** `overview`, `skills`, `signals`, `salary`, etc.
- **Population:** Programmatic (via `ensureRoleEnriched()`)
- **Approval:** Auto-populated, no manual approval

**SEO Blocks:**
- **Source:** Database table `seo_blocks` (Supabase)
- **Fields:** `faq`, `marketSignals`, `skillInsights`, `longForm`
- **Population:** Pre-warmed slots from DB (via `loadSeoBlocks()`)
- **Approval:** Database-driven, can be updated without code changes

### D) SEO Behavior

**Indexing:**
- **Role Pages:** ✅ Indexed (no robots meta tag = default index)
- **Skill/Category Pages:** ✅ Indexed (no robots meta tag = default index)
- **Keyword Pages:** ❌ NOINDEX (`<meta name="robots" content="noindex, follow" />`)
- **Pagination Pages:** ✅ Indexed (with canonical pointing to page 1 for page=1)

**Sitemap Inclusion:**
- **Index Page:** ✅ Included (`/remote-jobs`, priority 0.8, weekly)
- **Role Pages:** ❌ **NOT included** (only skill/category pages are in sitemap)
- **Skill/Category Pages:** ✅ Included (dynamic, priority based on job count: 0.6-0.9, weekly)
- **Keyword Pages:** ❌ NOT included (NOINDEX, so excluded)
- **Pagination Pages:** ❌ NOT included (only page 1 canonical in sitemap)

**Canonical URLs:**
- **Role Pages:** Canonical points to `/remote-jobs/[slug]` (self-referential)
- **Keyword Pages:** Canonical points to `/remote-jobs/[canonicalRole]` (e.g., keyword page → role page)
- **Pagination:** Page 1 canonical points to non-paginated URL

**Robots.txt:**
- **Allow:** `/guides/*` (includes `/remote-jobs/*` implicitly via wildcard)
- **Status:** ✅ Allowed

**Revalidation:**
- **ISR:** 30 minutes (`revalidate = 1800`)
- **Impact:** Fresh content without full rebuild

### E) Current Risks / Smells

**1. Sitemap Gap:**
- **Risk:** Role pages are NOT in sitemap, but are indexed
- **Impact:** Search engines may discover them via crawling, but not prioritized
- **Location:** `app/sitemap.ts` only includes skill/category pages (lines 339-358)

**2. Fallback Auto-Generation:**
- **Risk:** `getRemoteJobsConfigOrFallback()` creates pages for ANY slug not in config
- **Impact:** Unknown slugs can generate pages without approval
- **Example:** `/remote-jobs/random-slug-123` would create a page with auto-generated label
- **Mitigation:** Guard logic checks `SKILL_CATEGORY_SLUG_SET` before rendering, but fallback exists in metadata generation

**3. Keyword Page Canonical Confusion:**
- **Risk:** Keyword pages canonicalize to role pages, but keyword pages are NOINDEX
- **Impact:** Potential duplicate content signals (though mitigated by NOINDEX)
- **Example:** `remote-react-developer-jobs` → canonical `software-engineer`

**4. Hybrid Routing Logic:**
- **Risk:** Complex routing guard with multiple checks (role → skill/category → keyword → 404)
- **Impact:** Hard to reason about which pages exist
- **Location:** `app/remote-jobs/[slug]/page.tsx` lines 238-250

**5. Pagination Only for Skills/Categories:**
- **Risk:** Role pages don't support pagination, but may have many jobs
- **Impact:** Users may not see all jobs for a role
- **Note:** This appears intentional (role pages show insights, not job lists)

**6. Legacy Slug Mapping:**
- **Risk:** `LEGACY_SLUG_MAP` remaps slugs (e.g., `remote-software-engineer` → `software-engineer`)
- **Impact:** Multiple URLs can resolve to same content
- **Location:** `app/remote-jobs/[slug]/page.tsx` lines 147-174

### F) Level of Control

**New Role Pages:**
- **Requires:** Manual code change in `roles.config.ts`
- **Approval:** Code review + deploy
- **Auto-Generation:** ❌ No

**New Skill/Category Pages:**
- **Requires:** Manual code change in `remoteJobsConfig.ts`
- **Approval:** Code review + deploy
- **Auto-Generation:** ⚠️ Partial (fallback creates config, but guard prevents rendering)

**New Keyword Pages:**
- **Requires:** Manual code change in `keywords-wave1.ts`
- **Approval:** Code review + deploy
- **Auto-Generation:** ❌ No

**Content Updates:**
- **Role Enriched Data:** Auto-populated from database (no approval)
- **SEO Blocks:** Database-driven (can be updated without code changes)
- **Job Listings:** Auto-synced from ATS (no approval)

**Summary:** All slug creation requires manual code changes. Content within pages can be updated via database without code changes.

---

## 2. `/guides/*`

### A) Purpose / Intent
- **Primary Intent:** Educational content and career guidance
- **User Journey:** Users read guides about remote work, job search, career paths
- **Content Type:** Long-form educational articles (guides)

### B) Page Types

**1. Index Page:** `/guides`
- **Type:** Static (force-static)
- **Structure:** Lists all guides grouped by category
- **Slug:** Root level, no dynamic params
- **Content Sources:** Hybrid (legacy JSON + MDX)

**2. Guide Pages:** `/guides/[slug]`
- **Type:** Static (via `generateStaticParams`, `dynamicParams = false`)
- **Slug Structure:** Single slug parameter
- **Examples:** `best-remote-job-boards`, `how-to-find-remote-jobs`, `remote-software-engineer-jobs`
- **Rendering:** Hybrid model:
  - **Legacy JSON guides:** Rendered via `LegacyGuidePage` component
  - **MDX guides:** Rendered via Markdown with `react-markdown`
- **Content:** Includes TOC, FAQ, related guides, structured data

### C) Source of Truth

**Legacy JSON Guides:**
- **Source:** `data/guides/*.json` files
- **Type:** Manual JSON files in codebase
- **Export:** `allGuides` array, `guidesBySlug` map (from `data/guides/index.ts`)
- **Count:** ~40+ JSON guide files
- **Approval:** Manual file creation/editing required
- **Examples:** `best-remote-job-boards.json`, `how-to-find-remote-jobs.json`

**MDX Guides:**
- **Source:** `content/guides/*.mdx` files
- **Type:** Manual MDX files in codebase
- **Loading:** `getAllGuides()` reads from `content/guides` directory
- **Count:** ~80+ MDX files
- **Approval:** Manual file creation/editing required
- **Frontmatter:** Includes `slug`, `title`, `description`, `publishedAt`, `updatedAt`, `keywords`, etc.

**Related Guides:**
- **Source:** Database (Supabase) - similarity scoring
- **Function:** `getRelatedGuides(slug, 5)` computes related guides
- **Approval:** Auto-computed, no manual approval

**Static Params Generation:**
- **Process:** `generateStaticParams()` merges legacy JSON slugs + MDX slugs
- **Deduplication:** Legacy slugs take precedence (MDX slugs filtered if duplicate)
- **Output:** Array of `{ slug }` objects for static generation

### D) SEO Behavior

**Indexing:**
- **All Guide Pages:** ✅ Indexed (no robots meta tag = default index)
- **Index Page:** ✅ Indexed

**Sitemap Inclusion:**
- **Index Page:** ✅ Included (`/guides`, priority 0.8, weekly)
- **Legacy JSON Guides:** ✅ Included (all from `allGuides`, priority 0.7, monthly)
- **MDX Guides:** ✅ Included (filtered to exclude duplicates with JSON, priority 0.7, monthly)
- **Location:** `app/sitemap.ts` lines 249-273

**Canonical URLs:**
- **All Guides:** Canonical points to `/guides/[slug]` (self-referential)
- **Generated via:** `buildMetadata()` helper

**Robots.txt:**
- **Allow:** `/guides/*` explicitly listed
- **Status:** ✅ Allowed

**Structured Data:**
- **Type:** JSON-LD schemas (Article, FAQPage, BreadcrumbList)
- **Generation:** `generateGuideSchemas()` creates multiple schemas
- **Includes:** Headings, published/updated dates, FAQ items

**Revalidation:**
- **Type:** Static generation at build time
- **Updates:** Requires rebuild to reflect content changes

### E) Current Risks / Smells

**1. Hybrid Content Model:**
- **Risk:** Two content sources (JSON + MDX) with different rendering paths
- **Impact:** Inconsistent content structure, harder to maintain
- **Location:** `app/guides/[slug]/page.tsx` checks `guidesBySlug[slug]` first, then MDX

**2. Duplicate Prevention:**
- **Risk:** MDX guides filtered if slug matches legacy JSON guide
- **Impact:** MDX guides with same slug as JSON won't render
- **Mitigation:** `generateStaticParams()` filters duplicates, but could be confusing

**3. Related Guides Auto-Computation:**
- **Risk:** Related guides computed dynamically (similarity scoring)
- **Impact:** Related guides can change without content updates
- **Note:** This may be intentional for freshness

**4. Static Generation Limitation:**
- **Risk:** `dynamicParams = false` means unknown slugs return 404
- **Impact:** No fallback for typos or new guides not in static params
- **Mitigation:** All valid guides should be in `generateStaticParams()`

**5. Content File Scattering:**
- **Risk:** Guides split across `data/guides/` (JSON) and `content/guides/` (MDX)
- **Impact:** Harder to find/edit guides
- **Note:** Migration path unclear (are we moving from JSON to MDX?)

### F) Level of Control

**New Guide Pages:**
- **Legacy JSON:** Requires manual JSON file creation in `data/guides/`
- **MDX:** Requires manual MDX file creation in `content/guides/`
- **Approval:** Code review + deploy + rebuild
- **Auto-Generation:** ❌ No

**Content Updates:**
- **Legacy JSON:** Manual file editing + rebuild
- **MDX:** Manual file editing + rebuild
- **Related Guides:** Auto-computed (no approval needed)
- **Approval:** Code review + deploy

**Summary:** All guide creation requires manual file creation. Content updates require code changes and rebuild. Related guides are auto-computed.

---

## 3. `/definitions/*`

### A) Purpose / Intent
- **Primary Intent:** Educational glossary / knowledge base
- **User Journey:** Users look up remote work terminology and concepts
- **Content Type:** Short-form definitions with structured sections

### B) Page Types

**1. Index Page:** `/definitions`
- **Type:** Static (force-static)
- **Structure:** Lists all definitions grouped by category
- **Slug:** Root level, no dynamic params
- **Categories:** Uses `DEFINITION_CATEGORIES` from `lib/definitionCategories.ts`

**2. Definition Pages:** `/definitions/[slug]`
- **Type:** Static (via `generateStaticParams`)
- **Slug Structure:** Single slug parameter
- **Examples:** `remote-first`, `distributed-team`, `async-work`, `hybrid-work`
- **Rendering:** Structured definition page with:
  - Title and excerpt
  - Multiple sections (heading + content/items)
  - Related terms (with tooltips)
  - Related guides (from `definitionGuidesMap`)
  - JSON-LD structured data (DefinedTerm, WebPage)

### C) Source of Truth

**Definition Files:**
- **Source:** `data/definitions/*.json` files
- **Type:** Manual JSON files in codebase
- **Loading:** `getAllDefinitions()` reads all `.json` files from `data/definitions/`
- **Count:** Unknown (files read dynamically)
- **Approval:** Manual file creation/editing required
- **Structure:** Each file contains:
  - `title`, `slug`, `excerpt`
  - `sections[]` (heading, content, items)
  - `related[]` (array of related definition slugs)

**Category Assignment:**
- **Source:** `lib/definitionCategories.ts`
- **Function:** `getDefinitionCategoryId(def)` assigns category
- **Type:** Programmatic assignment based on definition content
- **Approval:** Logic-based, no manual approval

**Related Guides:**
- **Source:** `lib/definitionGuides.ts` (mapping file)
- **Type:** Manual TypeScript config (`definitionGuidesMap`)
- **Structure:** `Record<string, string[]>` mapping definition slug → guide slugs
- **Approval:** Manual code changes required

**Static Params Generation:**
- **Process:** `generateStaticParams()` calls `getAllDefinitions()` and maps to `{ slug }`
- **Output:** All definition slugs for static generation

### D) SEO Behavior

**Indexing:**
- **All Definition Pages:** ✅ Indexed (no robots meta tag = default index)
- **Index Page:** ✅ Indexed

**Sitemap Inclusion:**
- **Index Page:** ✅ Included (`/definitions`, priority 0.7, weekly)
- **Definition Pages:** ❌ **NOT included** in sitemap
- **Location:** `app/sitemap.ts` only includes index page (line 235)

**Canonical URLs:**
- **All Definitions:** Canonical points to `/definitions/[slug]` (self-referential)
- **Generated via:** `buildMetadata()` helper

**Robots.txt:**
- **Allow:** `/definitions/*` explicitly listed
- **Status:** ✅ Allowed

**Structured Data:**
- **Type:** JSON-LD schemas (DefinedTerm, WebPage, DefinedTermSet on index)
- **Includes:** Term code, description, related terms, category
- **Location:** Inline `<script>` tags in page components

**Revalidation:**
- **Type:** Static generation at build time
- **Updates:** Requires rebuild to reflect content changes

### E) Current Risks / Smells

**1. Sitemap Gap:**
- **Risk:** Definition pages are NOT in sitemap, but are indexed
- **Impact:** Search engines may discover them via crawling, but not prioritized
- **Location:** `app/sitemap.ts` missing definition pages

**2. Related Guides Manual Mapping:**
- **Risk:** `definitionGuidesMap` requires manual updates when guides/definitions change
- **Impact:** Related guides may become stale or incomplete
- **Location:** `lib/definitionGuides.ts` (assumed, not verified)

**3. Category Assignment Logic:**
- **Risk:** `getDefinitionCategoryId()` may have edge cases
- **Impact:** Definitions may be miscategorized
- **Note:** Logic-based assignment is good, but needs verification

**4. Related Terms Array:**
- **Risk:** `related[]` array in JSON files may contain invalid slugs
- **Impact:** Broken links if related definition doesn't exist
- **Mitigation:** Code filters out null results (line 67-78 in definition page)

**5. Static Generation:**
- **Risk:** `generateStaticParams()` reads files at build time
- **Impact:** New definition files require rebuild
- **Note:** This is expected for static sites

### F) Level of Control

**New Definition Pages:**
- **Requires:** Manual JSON file creation in `data/definitions/`
- **Approval:** Code review + deploy + rebuild
- **Auto-Generation:** ❌ No

**Content Updates:**
- **Requires:** Manual JSON file editing + rebuild
- **Related Terms:** Manual editing of `related[]` array in JSON
- **Related Guides:** Manual editing of `definitionGuidesMap` in code
- **Approval:** Code review + deploy

**Summary:** All definition creation requires manual file creation. Content updates require code changes and rebuild. Related terms/guides require manual maintenance.

---

## 4. `/tools/*`

### A) Purpose / Intent
- **Primary Intent:** Utility tools for job seekers
- **User Journey:** Users use web-based tools (job title normalizer, resume keyword extractor, calculators)
- **Content Type:** Interactive utility pages

### B) Page Types

**1. Index Page:** `/tools`
- **Type:** Static (force-static)
- **Structure:** Lists all available tools grouped by category
- **Slug:** Root level, no dynamic params
- **Categories:** ATS & Resume Tools, Calculators, etc.

**2. Dynamic Tool Pages:** `/tools/[slug]`
- **Type:** Dynamic (no static generation)
- **Slug Structure:** Single slug parameter
- **Examples:** `job-title-normalizer`, `resume-keyword-extractor`
- **Rendering:** Tool-specific page with:
  - Tool input/output interface
  - Tool metadata and instructions
  - Recommended jobs section (context-aware)
  - JSON-LD structured data (SoftwareApplication, HowTo)

**3. Static Tool Pages:**
- **Type:** Static routes (separate page files)
- **Examples:**
  - `/tools/remote-savings-calculator` → `app/tools/remote-savings-calculator/page.tsx`
  - `/tools/time-zone-overlap-calculator` → `app/tools/time-zone-overlap/page.tsx`
- **Rendering:** Custom page components (not using dynamic `[slug]` route)

### C) Source of Truth

**Dynamic Tool Definitions:**
- **Source:** `lib/tools/templates/index.ts`
- **Type:** Manual TypeScript config (`toolTemplates` object)
- **Loading:** `getToolDefinition(slug)` looks up in `toolTemplates`
- **Count:** 4 tools (job-title-normalizer, resume-keyword-extractor, remote-savings-calculator, time-zone-overlap)
- **Approval:** Manual code changes required
- **Structure:** Each tool has:
  - `slug`, `name`, `description`, `instructions[]`
  - `generate(input: string)` function

**Static Tool Pages:**
- **Source:** Separate page files in `app/tools/`
- **Type:** Manual page component files
- **Examples:** `remote-savings-calculator/page.tsx`, `time-zone-overlap/page.tsx`
- **Approval:** Manual code changes required

**Recommended Jobs:**
- **Source:** Database (Supabase) - job recommendations
- **Function:** `getRecommendedJobs(context, { limit: 5 })`
- **Context:** Built from tool output (e.g., normalized title, extracted skills)
- **Approval:** Auto-computed, no manual approval

**Tool Metadata:**
- **Source:** `buildToolMetadata(tool)` helper
- **Type:** Generated from tool definition
- **Includes:** Title, description, keywords

### D) SEO Behavior

**Indexing:**
- **All Tool Pages:** ✅ Indexed (no robots meta tag = default index)
- **Index Page:** ✅ Indexed

**Sitemap Inclusion:**
- **Index Page:** ✅ Included (`/tools`, priority 0.6, weekly)
- **Static Tool Pages:** ✅ Included (explicit entries):
  - `/tools/remote-savings-calculator` (priority 0.6, weekly)
  - `/tools/time-zone-overlap-calculator` (priority 0.6, weekly)
- **Dynamic Tool Pages:** ✅ Included (explicit entries):
  - `/tools/job-title-normalizer` (priority 0.5, weekly)
  - `/tools/resume-keyword-extractor` (priority 0.5, weekly)
- **Location:** `app/sitemap.ts` lines 163-227

**Canonical URLs:**
- **All Tools:** Canonical points to `/tools/[slug]` (self-referential)
- **Generated via:** `buildToolMetadata()` or explicit metadata

**Robots.txt:**
- **Status:** ⚠️ **NOT explicitly listed** (no `/tools/*` rule)
- **Impact:** Relies on default allow behavior (likely allowed, but not explicit)

**Structured Data:**
- **Type:** JSON-LD schemas (SoftwareApplication, HowTo for resume tool)
- **Includes:** Tool name, description, URL, application category
- **Location:** Inline `<script>` tags in page components

**Revalidation:**
- **Type:** Dynamic rendering (no ISR)
- **Updates:** Real-time (no caching for tool pages)

### E) Current Risks / Smells

**1. Dual Route System:**
- **Risk:** Some tools use dynamic `[slug]` route, others use static page files
- **Impact:** Inconsistent routing, harder to maintain
- **Examples:** 
  - Dynamic: `job-title-normalizer`, `resume-keyword-extractor`
  - Static: `remote-savings-calculator`, `time-zone-overlap-calculator`

**2. Missing Robots.txt Rule:**
- **Risk:** `/tools/*` not explicitly allowed in robots.txt
- **Impact:** Relies on default behavior (may be allowed, but not guaranteed)
- **Location:** `app/robots.ts` doesn't list `/tools/*`

**3. Tool Definition Lookup:**
- **Risk:** `getToolDefinition(slug)` returns `null` if slug not found
- **Impact:** Unknown slugs return 404 (good, but no fallback)
- **Location:** `lib/tools/engine.ts` line 15-17

**4. Recommended Jobs Context:**
- **Risk:** Recommended jobs built from tool output (may be empty/invalid)
- **Impact:** Empty recommended jobs section if context invalid
- **Mitigation:** Code checks for `effectiveCtaContext && output` before fetching

**5. Static vs Dynamic Tool Pages:**
- **Risk:** Two different rendering paths for tools
- **Impact:** Inconsistent UX and maintenance burden
- **Note:** May be intentional (some tools need custom UI)

### F) Level of Control

**New Dynamic Tool Pages:**
- **Requires:** 
  1. Add tool definition to `lib/tools/templates/index.ts`
  2. Implement tool template with `generate()` function
  3. Add sitemap entry (manual)
- **Approval:** Code review + deploy
- **Auto-Generation:** ❌ No

**New Static Tool Pages:**
- **Requires:** Create new page file in `app/tools/[slug]/page.tsx`
- **Approval:** Code review + deploy
- **Auto-Generation:** ❌ No

**Content Updates:**
- **Tool Definitions:** Manual code editing
- **Recommended Jobs:** Auto-computed from tool output
- **Approval:** Code review + deploy

**Summary:** All tool creation requires manual code changes. Dynamic tools require template definition, static tools require page file. Recommended jobs are auto-computed.

---

## Summary Comparison

| Section | Page Types | Source of Truth | Sitemap | Indexed | Auto-Gen Risk |
|---------|-----------|----------------|---------|---------|---------------|
| `/remote-jobs/*` | Role, Skill/Category, Keyword, Pagination | Manual TS configs + DB | Partial (missing roles) | Yes (except keywords) | ⚠️ Fallback exists |
| `/guides/*` | Index, Guide pages | Manual JSON + MDX files | Yes (all) | Yes | ❌ No |
| `/definitions/*` | Index, Definition pages | Manual JSON files | Partial (missing definitions) | Yes | ❌ No |
| `/tools/*` | Index, Tool pages | Manual TS configs + page files | Yes (all) | Yes | ❌ No |

---

## Key Findings

1. **Sitemap Gaps:** Role pages and definition pages are indexed but not in sitemap
2. **Hybrid Content Models:** Guides and tools use multiple content sources (JSON + MDX, dynamic + static)
3. **Manual Control:** All slug creation requires manual code changes (good for Ajie-first approach)
4. **Auto-Generation Risk:** Only `/remote-jobs/*` has fallback auto-generation (via `getRemoteJobsConfigOrFallback`)
5. **NOINDEX Rules:** Keyword pages in `/remote-jobs/*` are NOINDEX (intentional)
6. **Pagination:** Only skill/category pages support pagination in `/remote-jobs/*`

---

## Unclear Areas

1. **Definition Count:** Exact number of definition files unknown (read dynamically)
2. **Guide Migration:** Unclear if migration from JSON to MDX is in progress
3. **Tool Route Strategy:** Unclear why some tools use dynamic `[slug]` and others use static pages
4. **Related Content Updates:** How often are related guides/definitions updated?
5. **SEO Blocks Population:** How are `seo_blocks` table entries created/updated?

---

**End of Audit Report**











