// lib/sitemap-chunking.ts
// Enterprise chunking utilities for sitemap generation

/**
 * Chunks an array into smaller arrays of specified size
 * @param arr - Array to chunk
 * @param size - Size of each chunk
 * @returns Array of chunks
 */
export function chunkArray<T>(arr: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < arr.length; i += size) {
    chunks.push(arr.slice(i, i + size));
  }
  return chunks;
}

/**
 * Maximum URLs per sitemap according to XML sitemap spec
 */
export const MAX_URLS_PER_SITEMAP = 10000;

/**
 * Calculates chunking information for a given array length
 * @param length - Length of the array to chunk
 * @param chunkSize - Size of each chunk (default: MAX_URLS_PER_SITEMAP)
 * @returns Object containing chunk count and whether chunking is needed
 */
export function getChunkingInfo(
  length: number,
  chunkSize: number = MAX_URLS_PER_SITEMAP
): { needsChunking: boolean; chunkCount: number } {
  const needsChunking = length > chunkSize;
  const chunkCount = needsChunking ? Math.ceil(length / chunkSize) : 1;
  return { needsChunking, chunkCount };
}

/**
 * Generates sitemap chunk filenames
 * @param baseName - Base name (e.g., "sitemap-categories")
 * @param chunkIndex - 1-based chunk index
 * @returns Filename for the chunk
 */
export function getChunkFilename(baseName: string, chunkIndex: number): string {
  return chunkIndex === 1
    ? `${baseName}.xml`
    : `${baseName}-${chunkIndex}.xml`;
}

