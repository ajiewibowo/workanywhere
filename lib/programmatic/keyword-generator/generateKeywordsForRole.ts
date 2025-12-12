import { keywordModifiers } from "../keywords/modifiers";

export function generateKeywordsForRole(roleSlug: string): string[] {
  const results = new Set<string>();
  const base = roleSlug.replace(/-/g, " "); // "software engineer"

  // base remote
  results.add(`${base} remote`);
  results.add(`remote ${base}`);

  // seniority x remote
  keywordModifiers.seniority.forEach((sen) => {
    results.add(`${sen} ${base} remote`);
    results.add(`${sen} remote ${base}`);
  });

  // contract x remote
  keywordModifiers.contract.forEach((c) => {
    results.add(`${base} ${c} remote`);
  });

  // other remote-style
  keywordModifiers.remote.forEach((r) => {
    results.add(`${base} ${r}`);
  });

  return Array.from(results);
}
