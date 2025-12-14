# 🎯 Canonical Role Expansion Strategy

## 📋 Executive Summary

**Objective:** Menambahkan ±260 canonical roles ke sistem WA.pro dengan perubahan minimal, tanpa auto-magic, dan punya QA jelas.

**Status:** ✅ Design Complete | 🚧 Implementation In Progress

---

## 🏗️ Registry Strategy (STEP 1)

### Current State

- **50 LOCKED roles** → `lib/programmatic/data/roles.config.ts` (CANONICAL_ROLES array)
- **Routing guard** → `CANONICAL_ROLE_SLUG_SET` dari `roles.config.ts`
- **Enrichment** → Auto-seed via `ensureRoleEnriched()`

### Proposed Structure

```
lib/programmatic/data/canonical-roles/
├── roles.ts                    # Existing 50 roles (LOCKED, enabled: true)
├── staged-roles.ts             # NEW: 260 roles (default enabled: false)
├── index.ts                    # Unified exports with enablement filtering
└── families.ts                 # Existing family definitions
```

### Why This Approach?

✅ **KISS Principle:**
- Existing 50 roles tetap di `roles.ts` (no breaking changes)
- New roles di file terpisah (`staged-roles.ts`)
- Clear separation: LOCKED vs STAGED

✅ **No File Monster:**
- Split per category dalam `staged-roles.ts` (comments)
- Total ~260 roles masih manageable dalam 1 file
- Bisa split lebih lanjut kalau perlu (future-proof)

✅ **Zero Breaking Changes:**
- Existing code tetap jalan
- Routing guard hanya perlu check `enabled` flag
- Backward compatible

---

## 🚦 Staged Enablement (STEP 2)

### Enablement Flag

```typescript
export type CanonicalRole = {
  slug: string;
  label: string;
  family: RoleFamilyId;
  group: string;
  enabled?: boolean; // Default: true (existing), false (staged)
};
```

### Enablement Rules

1. **Existing 50 roles:** `enabled: true` (implicit, tidak perlu set)
2. **New 260 roles:** `enabled: false` (explicit, harus di-enable manual)
3. **Enablement process:**
   - Manual edit file `staged-roles.ts`
   - Set `enabled: true` untuk batch (20-30 roles)
   - Deploy → roles langsung aktif

### Helper Functions

```typescript
// Get all canonical roles (enabled + disabled)
getAllCanonicalRoles(): CanonicalRole[]

// Get only enabled canonical roles (for routing/sitemap)
getEnabledCanonicalRoles(): CanonicalRole[]

// Check if role is enabled
isCanonicalRoleEnabled(slug: string): boolean
```

---

## 🔄 Enrichment Hook (STEP 3)

### Analysis

**Existing Pipeline:**
- `ensureRoleEnriched()` → Auto-seeds minimal structure
- `init-role-enriched-content.ts` → Generates SEO blocks
- No cron needed → Runs on-demand

**Decision: ✅ REUSE EXISTING PIPELINE**

**Why Safe:**
- `ensureRoleEnriched()` sudah handle canonical roles
- Auto-seed minimal structure untuk roles baru
- No breaking changes needed
- Enrichment bisa jalan setelah role di-enable

**Action Required:**
- ❌ NO new cron
- ✅ Reuse `ensureRoleEnriched()`
- ✅ Roles akan auto-seed saat pertama kali diakses

---

## ✅ QA Plan (STEP 4)

### Manual QA Checklist

**Per Role (sample 5-10 roles):**

- [ ] Route renders OK (`/remote-jobs/{slug}`)
- [ ] Layout tidak broken (hero, jobs list, SEO blocks)
- [ ] Empty state valid (minimal overview shown)
- [ ] Internal linking masuk akal (related roles)
- [ ] Metadata correct (title, description, canonical)

### Automated QA Script

**File:** `scripts/qa-canonical-roles.ts`

**Checks:**
1. ✅ All enabled roles return 200 OK
2. ✅ Page renders without errors
3. ✅ Job count logic works
4. ✅ No broken links
5. ✅ Metadata present

**Usage:**
```bash
npm run qa:canonical-roles
# or
tsx scripts/qa-canonical-roles.ts
```

**Output:**
- ✅ Pass: Role page OK
- ❌ Fail: Role page broken (with error details)
- ⚠️ Warning: Role page OK but no jobs found

---

## 📦 Implementation Checklist

- [x] STEP 1: Registry strategy design
- [ ] STEP 2: Add enablement flag to CanonicalRole type
- [ ] STEP 3: Create staged-roles.ts with 260 roles (disabled)
- [ ] STEP 4: Update routing guard to check enabled status
- [ ] STEP 5: Create QA script
- [ ] STEP 6: Update index.ts exports
- [ ] STEP 7: Test with sample batch (enable 5 roles)

---

## 🚨 Anti-Patterns (AVOIDED)

❌ Tidak auto-generate canonical  
❌ Tidak ATS-decided  
❌ Tidak SEO spam  
❌ Tidak bikin sistem baru  
❌ Tidak over-abstract  

✅ Canonical = product decision  
✅ Manual enablement  
✅ Staged rollout  
✅ KISS approach  

---

## 📊 Rollout Plan

### Phase 1: Infrastructure (Week 1)
- ✅ Registry structure
- ✅ Enablement flag
- ✅ Helper functions

### Phase 2: Data Population (Week 1)
- ✅ Parse 260 roles from markdown
- ✅ Map to families/groups
- ✅ Add to staged-roles.ts (disabled)

### Phase 3: Testing (Week 1-2)
- ✅ QA script
- ✅ Enable 5-10 test roles
- ✅ Manual QA
- ✅ Fix issues

### Phase 4: Gradual Rollout (Week 2+)
- ✅ Enable 20-30 roles per batch
- ✅ Monitor traffic/errors
- ✅ Iterate

---

## 🔗 Related Files

- `docs/canonical-role-set.md` → 50 LOCKED roles
- `docs/260-additional-canonical-role-set.md` → 260 candidate roles
- `lib/programmatic/data/roles.config.ts` → Current canonical roles
- `app/remote-jobs/[slug]/page.tsx` → Routing guard

