import crypto from 'crypto';
import { makeSlug } from './slug';

export type JobSlugInput = {
  title: string;
  source: string;
  sourceJobId?: string;
  companyName?: string;
};

/**
 * Generate a short hash (6 hex chars) from job metadata
 * This creates a deterministic, collision-resistant identifier
 */
function generateShortHash(input: JobSlugInput): string {
  const hashKey = [
    input.title,
    input.source,
    input.sourceJobId || '',
    input.companyName || '',
  ].join('|');

  const hash = crypto.createHash('md5').update(hashKey).digest('hex');
  return hash.substring(0, 6);
}

/**
 * Generate a list of slug candidates for a job, in priority order
 *
 * Strategy:
 * 1. Try the base slug (from title only)
 * 2. Fallback to base slug + short hash (collision-resistant)
 *
 * This ensures clean URLs while handling duplicates gracefully.
 * Hash is derived from title + source + sourceJobId + company,
 * ensuring uniqueness without exposing the source in the URL.
 */
export function getJobSlugCandidates(input: JobSlugInput): string[] {
  const base = makeSlug(input.title);

  if (!base) {
    return [];
  }

  const shortHash = generateShortHash(input);

  const candidates = [
    base,
    `${base}-${shortHash}`,
  ];

  // Return unique candidates only
  return Array.from(new Set(candidates)).filter(Boolean);
}
