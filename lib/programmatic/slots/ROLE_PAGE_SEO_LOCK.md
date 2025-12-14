# 🔒 Role Page SEO Pipeline Lock

**Status:** ✅ LOCKED  
**Date:** 2025-01-XX  
**Purpose:** Prevent SEO content regression for canonical role pages

---

## Overview

Canonical role pages are locked to ensure SEO content **ALWAYS** comes from GPT-enriched data (`role_enriched` table) and **NEVER** regresses to template/fallback content.

---

## Source of Truth

**SEO Content Source:** `role_enriched` table (GPT-4o-mini output via `cli/generate-role-seo-lite.ts`)

**Fields:**
- `role_enriched.long_form`
- `role_enriched.skill_insights`
- `role_enriched.market_signals`
- `role_enriched.faq`

---

## Guardrails

### 1. Slot Engine Lock (`load-seo-blocks.ts`)

- **Canonical roles:** Slot/template engine is **DISABLED**
- If GPT data is missing → return empty blocks (never fallback to template)
- Non-canonical roles can still use fallback (legacy behavior)

### 2. Normalization Lock (`normalizeRolePageData.ts`)

- **Canonical roles:** If GPT data is missing → return null/empty (never fallback)
- **Non-canonical roles:** Can fallback to legacy SEO template

### 3. Template Lock (`role-template.tsx`)

- Layout is **FROZEN** - no JSX changes allowed
- All SEO changes must happen in **DATA layer** only
- Template reads from normalized data (never generates SEO)

---

## Rules

✅ **DO:**
- Use GPT-enriched content from `role_enriched` table
- Return empty/null if GPT data is missing (canonical roles)
- Make SEO changes in data loaders/normalizers

❌ **DON'T:**
- Use slot/template engine for canonical role pages
- Fallback to template SEO for canonical roles
- Modify RoleTemplate JSX for SEO changes
- Override GPT data with template content

---

## Files Modified

- `lib/programmatic/slots/load-seo-blocks.ts` - Slot engine guard
- `lib/role-page/normalizeRolePageData.ts` - Source of truth lock
- `lib/programmatic/templates/__locked__/role-template.tsx` - Template freeze
- `lib/programmatic/slots/init-role-enriched-content.ts` - Clarification comment

---

## SEO Enrichment Script

**Script:** `cli/generate-role-seo-lite.ts`

This script generates GPT-enriched content and writes to `role_enriched` table.  
This is the **SOURCE** of GPT content, not the slot/template engine.
