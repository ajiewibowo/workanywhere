/**
 * Concurrency limiter for parallel ATS operations
 */

type LimitFunction = <T>(fn: () => Promise<T>) => Promise<T>;

/**
 * Creates a concurrency limiter using p-limit pattern
 * @param maxConcurrent - Maximum number of concurrent operations
 * @returns Function that wraps async operations with concurrency control
 */
export function createLimit(maxConcurrent: number): LimitFunction {
  const queue: Array<() => void> = [];
  let activeCount = 0;

  const next = () => {
    activeCount--;
    if (queue.length > 0) {
      const resolve = queue.shift();
      if (resolve) resolve();
    }
  };

  const run = async <T>(fn: () => Promise<T>): Promise<T> => {
    if (activeCount >= maxConcurrent) {
      await new Promise<void>((resolve) => queue.push(resolve));
    }

    activeCount++;
    try {
      return await fn();
    } finally {
      next();
    }
  };

  return run;
}

/**
 * Default concurrency limit for ATS operations
 * Can be overridden via ATS_MAX_CONCURRENCY environment variable
 */
export const DEFAULT_CONCURRENCY = parseInt(
  process.env.ATS_MAX_CONCURRENCY || '5',
  10
);

/**
 * Pre-configured limit function using default concurrency
 */
export const limit = createLimit(DEFAULT_CONCURRENCY);
