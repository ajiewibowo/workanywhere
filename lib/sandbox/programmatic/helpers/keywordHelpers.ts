/**
 * Keyword helper functions untuk Programmatic Engine
 */

/**
 * Build array of keywords untuk role tertentu
 * Menggunakan variasi pattern untuk SEO
 */
export function buildRoleKeywords(role: string): string[] {
  const keywords: string[] = [];

  // Base keywords
  keywords.push(`${role} remote jobs`);
  keywords.push(`remote ${role} positions`);
  keywords.push(`work from home ${role}`);

  // Variasi dengan "remote" di depan
  keywords.push(`remote ${role} opportunities`);
  keywords.push(`remote ${role} careers`);

  // Variasi dengan "work from anywhere"
  keywords.push(`work from anywhere ${role}`);
  keywords.push(`${role} work from anywhere`);

  return keywords;
}

