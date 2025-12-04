# JSON-LD Schema Implementation for Role Pages

## 📋 Overview

Implementasi JSON-LD schema "Occupation" untuk semua role pages di WorkAnywhere.pro untuk meningkatkan SEO trust dan LLM indexing.

## 🗂️ Files Modified/Created

### New Files
- **`lib/programmatic/seo/role-jsonld.ts`** - Helper untuk generate JSON-LD schema
- **`lib/sandbox/programmatic/test-jsonld.ts`** - Unit test untuk validasi output
- **`lib/sandbox/programmatic/test-jsonld-fallback.ts`** - Test untuk fallback logic

### Modified Files
- **`app/remote-jobs/[slug]/page.tsx`** - Role page yang inject JSON-LD schema

## 🎯 Features

### ✅ JSON-LD Schema Structure
```json
{
  "@context": "https://schema.org",
  "@type": "Occupation",
  "name": "Frontend Developer",
  "url": "https://www.workanywhere.pro/remote-jobs/frontend-developer",
  "description": "Remote Frontend Developer jobs...",
  "occupationalCategory": "Remote Frontend Developer",
  "occupationLocation": {
    "@type": "DefinedRegion",
    "name": "Remote"
  },
  "skills": ["react", "typescript", "next.js"]
}
```

### ✅ Fallback Logic
1. **Description fallback**:
   - Primary: `semantic.shortSummary` atau `role.seoDescription`
   - Fallback: `"Remote {Title} roles on WorkAnywhere.pro."`
   - With skills: Adds `"Typical roles work with {skill1}, {skill2}, {skill3}."`

2. **Skills normalization**:
   - Deduplication (case-insensitive)
   - Trim & remove empty strings
   - Limit to max 10 skills
   - Merge from `semantic.coreSkills` + `roleConfig.defaultFilters.keywords`

3. **Safety guards**:
   - Empty slug/title → fallback to `"Remote Role"` / `"remote-role"`
   - Empty skills array → field tidak di-render
   - Always valid JSON output

## 🧪 Testing

### Run unit tests
```bash
# Test basic output
pnpm tsx lib/sandbox/programmatic/test-jsonld.ts

# Test fallback logic
pnpm tsx lib/sandbox/programmatic/test-jsonld-fallback.ts
```

### Validate in production
1. Build the project: `pnpm build`
2. Visit role pages in dev: `pnpm dev`
   - `/remote-jobs/frontend-developer`
   - `/remote-jobs/backend-developer`
   - `/remote-jobs/ai-engineer`
3. View Page Source → search for `<script type="application/ld+json">`
4. Copy JSON → validate at [Google Rich Results Test](https://search.google.com/test/rich-results)

## 📊 Impact

- ✅ **SEO**: Schema.org markup untuk better search understanding
- ✅ **LLM Indexing**: Structured data untuk AI search engines
- ✅ **Zero Hydration Issues**: Pure server-side rendering
- ✅ **Type-safe**: Full TypeScript support
- ✅ **Scalable**: Automatic untuk semua role pages

## 🔧 Usage

```typescript
import { stringifyRoleJsonLd } from "@/lib/programmatic/seo/role-jsonld";

const jsonLd = stringifyRoleJsonLd({
  slug: "frontend-developer",
  title: "Frontend Developer",
  description: "Remote frontend jobs...",
  skills: ["react", "typescript"],
});

// Inject in page
<script
  type="application/ld+json"
  dangerouslySetInnerHTML={{ __html: jsonLd }}
/>
```

## 🚀 Next Steps (Future Enhancements)

- [ ] Add `estimatedSalary` field (need salary data aggregation)
- [ ] Add `responsibilities` field (from role semantic)
- [ ] Add `educationRequirements` (optional, dari config)
- [ ] Track Google Search Console rich result impressions

## 📝 Notes

- Schema ini auto-generated untuk semua role pages via RoleFactory
- Tidak perlu manual update per role
- Semantic data di `role-semantic.json` otomatis ter-sync
- Server component → no client-side overhead
