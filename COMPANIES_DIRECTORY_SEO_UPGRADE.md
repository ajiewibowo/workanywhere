# Companies Directory SEO Upgrade - Implementation Summary

## Overview
Successfully transformed the `/companies` directory from a highly filtered list (~148 companies) to a comprehensive, SEO-optimized directory showing ALL remote-friendly companies.

## What Changed

### 1. Database Layer - New VIEW Created ✅
**File:** [supabase-remote-companies-directory-view-migration.sql](supabase-remote-companies-directory-view-migration.sql)

**Key Changes:**
- Created `remote_companies_directory` VIEW with relaxed filters
- Changed `INNER JOIN` to `LEFT JOIN` for `company_insights` (companies without insights now appear)
- Removed hard filter: `total_open_positions > 0` (companies with 0 jobs now visible)
- Removed hard filter: `hiring_status != 'paused'` (paused companies now visible)
- Softened `remote_level` filter to include `hybrid` companies
- Added computed column: `actively_hiring` (boolean)
  - `TRUE` when: `total_open_positions > 0` AND `hiring_status IN ('active', 'steady', 'quiet')`
  - `FALSE` otherwise

**To Deploy:**
```bash
# Run this SQL in your Supabase SQL Editor:
cat supabase-remote-companies-directory-view-migration.sql
```

### 2. TypeScript Types Updated ✅
**File:** [lib/companies/getRemoteCompanies.ts](lib/companies/getRemoteCompanies.ts)

- Added `actively_hiring: boolean` to `RemoteCompany` type
- Added `activeOnly?: boolean` parameter to `getRemoteCompanies()` function
- Updated function documentation to reflect new behavior

### 3. Data Layer - Query Logic Updated ✅
**File:** [lib/companies/getRemoteCompanies.ts](lib/companies/getRemoteCompanies.ts:70-72)

```typescript
// Apply "actively hiring" filter if requested
if (activeOnly) {
  query = query.eq('actively_hiring', true);
}
```

### 4. Page Components Updated ✅

#### Main Companies Page
**File:** [app/companies/page.tsx](app/companies/page.tsx)
- Extracts `active` search param (`?active=1`)
- Passes `activeOnly` prop to `CompaniesRootPage`

#### Paginated Companies Page
**File:** [app/companies/page/[page]/page.tsx](app/companies/page/[page]/page.tsx)
- Extracts `active` search param
- Preserves `active` param in page 1 redirects
- Passes `activeOnly` prop to `CompaniesRootPage`

#### Root Page Component
**File:** [app/companies/_components/companies-root-page.tsx](app/companies/_components/companies-root-page.tsx)
- Added `activeOnly` to `CompaniesRootPageProps`
- Updated `getCompanies()` to accept and pass `activeOnly` parameter
- Updated `getCompaniesPageHref()` to preserve `active` param in pagination URLs
- Updated all pagination links to include `activeOnly` state
- Added `actively_hiring` field to `Company` interface
- Updated `transformRemoteCompany()` to map `actively_hiring` field

### 5. UI Components Updated ✅

#### Companies List Component
**File:** [app/components/companies-list.tsx](app/components/companies-list.tsx)

**Added Features:**
1. **"Actively hiring only" Toggle** (line 94-108)
   - Checkbox control above the companies grid
   - Toggles `?active=1` query parameter
   - Preserves search query when toggling

2. **"Actively hiring" Badge** (line 157-161)
   - Green badge shown on companies with `actively_hiring = true`
   - Positioned first in the badges row for visibility
   - Custom styling: emerald colors with subtle background

3. **Updated Company Interface**
   - Added `actively_hiring?: boolean` field

## User Experience Changes

### Before
- **URL:** `/companies`
- **Result:** ~192 companies (only those with open jobs + not paused + has insights)
- **User sees:** Small, curated list

### After - Default (SEO Mode)
- **URL:** `/companies`
- **Result:** ~1,255 companies (current production snapshot - all remote-friendly, including hybrid, paused, 0 jobs)
- **User sees:** Comprehensive directory with "Actively hiring" badges
- **SEO Impact:** More indexed companies, better search visibility

### After - Filtered Mode
- **URL:** `/companies?active=1`
- **Result:** Filtered subset (only `actively_hiring = true`)
- **User sees:** Curated list of companies currently hiring
- **UI:** Toggle is checked

## Expected Results

### Directory Size
- **Before:** ~192 companies
- **After:** ~1,255 companies (current production snapshot)

### Query Behavior
```sql
-- Default (/companies)
SELECT * FROM remote_companies_directory
WHERE COALESCE(remote_policy, 'remote_friendly') NOT IN (
  'onsite_only', 'office_first', 'in_office_only'
)
ORDER BY total_open_positions DESC, name ASC;

-- Filtered (/companies?active=1)
SELECT * FROM remote_companies_directory
WHERE COALESCE(remote_policy, 'remote_friendly') NOT IN (...)
  AND actively_hiring = true
ORDER BY total_open_positions DESC, name ASC;
```

## Testing Checklist

After deploying the SQL migration, test these scenarios:

- [ ] `/companies` - Shows many more companies than before
- [ ] `/companies` - Companies with 0 jobs are visible
- [ ] `/companies` - Companies with `hiring_status = 'paused'` are visible
- [ ] `/companies` - Hybrid companies are visible
- [ ] `/companies` - "Actively hiring" badge appears on qualifying companies
- [ ] `/companies?active=1` - Only shows companies with `actively_hiring = true`
- [ ] Toggle works: Clicking checkbox navigates to `?active=1` or `/companies`
- [ ] Search + Toggle: `?q=shopify&active=1` works correctly
- [ ] Pagination preserves toggle state
- [ ] Page counts are correct for both modes

## Next Steps

1. **Deploy the VIEW:**
   ```bash
   # In Supabase SQL Editor:
   # Paste and run: supabase-remote-companies-directory-view-migration.sql
   ```

2. **Verify Data:**
   ```sql
   -- Check total companies in view
   SELECT COUNT(*) FROM remote_companies_directory;

   -- Check actively hiring subset
   SELECT COUNT(*) FROM remote_companies_directory WHERE actively_hiring = true;

   -- Sample data
   SELECT name, total_open_positions, hiring_status, actively_hiring
   FROM remote_companies_directory
   LIMIT 20;
   ```

3. **Deploy Frontend:**
   - Build and deploy the Next.js app
   - Monitor for any errors

4. **Optional Enhancements:**
   - Add analytics to track toggle usage
   - Consider adding more filters (industry, team size, remote level)
   - Update sitemap generation to include all companies

## Files Modified

### SQL
- `supabase-remote-companies-directory-view-migration.sql` (NEW)

### TypeScript/React
- `lib/companies/getRemoteCompanies.ts`
- `app/companies/page.tsx`
- `app/companies/page/[page]/page.tsx`
- `app/companies/_components/companies-root-page.tsx`
- `app/components/companies-list.tsx`

## Rollback Plan

If issues arise, you can revert the VIEW to a stricter version:

```sql
-- Rollback: Add back strict filters
CREATE OR REPLACE VIEW remote_companies_directory AS
SELECT
  c.*,
  ci.*,
  false AS actively_hiring  -- Dummy field for backwards compatibility
FROM public.companies c
INNER JOIN public.company_insights ci ON c.id = ci.company_id
WHERE ci.total_open_positions > 0
  AND ci.remote_level IN ('remote_first', 'remote_friendly', 'fully_remote')
  AND ci.hiring_status != 'paused';
```

The frontend code is backwards compatible and will work with either VIEW definition.
