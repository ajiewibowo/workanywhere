import crypto from 'crypto';

/**
 * Generate SHA1 hash for deduplication
 */
export function generateHash(data: string): string {
  return crypto.createHash('sha1').update(data).digest('hex');
}

/**
 * Generate hash from job data for deduplication
 */
export function generateJobHash(job: {
  title: string;
  company: string;
  source: string;
  source_url: string;
}): string {
  const data = `${job.title}|${job.company}|${job.source}|${job.source_url}`;
  return generateHash(data);
}

/**
 * Generate checksum for job deduplication based on title + company + apply_url
 */
export function makeJobChecksum(job: {
  title: string;
  company: string;
  applyUrl: string;
}): string {
  const data = `${job.title}|${job.company}|${job.applyUrl}`;
  return generateHash(data);
}

