import { canonicalRoles } from "@/lib/programmatic/keywords/role-dictionary";

// Phase 36 – resolveKeywordToRole
// KISS algorithm untuk mendeteksi canonical role dari slug keyword.

export function resolveKeywordToRole(keywordSlug: string): string | null {
  const tokens = keywordSlug.split("-"); // contoh: junior-software-engineer-remote

  // Priority match: multi-word roles (software engineer, product manager)
  for (const role of canonicalRoles) {
    const roleParts = role.split("-");
    const matchesAll = roleParts.every((p) => tokens.includes(p));
    if (matchesAll) return role;
  }

  // Fallback: token-level match
  for (const role of canonicalRoles) {
    if (tokens.includes(role)) return role;
  }

  return null;
}
