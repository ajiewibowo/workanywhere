/**
 * Detect if an error is a Postgres unique constraint violation
 * specifically for the jobs_slug_key constraint
 *
 * @param error - The error to check
 * @returns true if the error is a slug unique constraint violation
 */
export function isJobSlugUniqueViolation(error: unknown): boolean {
  if (!error) {
    return false;
  }

  const errorObj = error as any;
  const message = (errorObj.message || '').toLowerCase();
  const details = (errorObj.details || '').toLowerCase();
  const code = errorObj.code || '';

  // Postgres unique violation error code is '23505'
  const isUniqueViolation = code === '23505';

  // Check if the error message/details mention both:
  // 1. "duplicate key value"
  // 2. "jobs_slug_key" (the constraint name)
  const hasDuplicateKeyMessage =
    message.includes('duplicate key value') ||
    details.includes('duplicate key value');

  const hasSlugConstraint =
    message.includes('jobs_slug_key') ||
    details.includes('jobs_slug_key');

  return isUniqueViolation && hasDuplicateKeyMessage && hasSlugConstraint;
}
