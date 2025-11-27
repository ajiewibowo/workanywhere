/**
 * Fetch wrapper with exponential backoff and structured logging
 */

import { classifyError } from './classifyError';
import { wait } from './delay';

export interface FetchWithRetryOptions {
  maxAttempts?: number;
  baseDelay?: number;
  maxJitter?: number;
  source?: string;
  timeout?: number;
}

export interface RetryLog {
  engine: string;
  source: string;
  attempt: number;
  status: 'retrying' | 'failed' | 'success';
  delay_ms?: number;
  error?: string;
  url?: string;
  statusCode?: number;
}

const DEFAULT_OPTIONS: Required<FetchWithRetryOptions> = {
  maxAttempts: 5,
  baseDelay: 1000, // 1 second
  maxJitter: 200, // 0-200ms random jitter
  source: 'unknown',
  timeout: 30000, // 30 seconds
};

/**
 * Generates a random jitter value between 0 and maxJitter
 */
function getJitter(maxJitter: number): number {
  return Math.floor(Math.random() * maxJitter);
}

/**
 * Calculates exponential backoff delay with jitter
 * Formula: baseDelay * 2^(attempt - 1) + jitter
 */
function calculateDelay(attempt: number, baseDelay: number, maxJitter: number): number {
  const exponentialDelay = baseDelay * Math.pow(2, attempt - 1);
  const jitter = getJitter(maxJitter);
  return exponentialDelay + jitter;
}

/**
 * Logs retry attempt with structured format
 */
function logRetry(log: RetryLog): void {
  const timestamp = new Date().toISOString();
  const logData = {
    timestamp,
    ...log,
  };

  if (log.status === 'failed') {
    console.error('[ATS Retry]', JSON.stringify(logData));
  } else if (log.status === 'retrying') {
    console.warn('[ATS Retry]', JSON.stringify(logData));
  } else {
    console.log('[ATS Retry]', JSON.stringify(logData));
  }
}

/**
 * Creates a fetch request with timeout support
 */
async function fetchWithTimeout(
  url: string,
  options: RequestInit | undefined,
  timeoutMs: number
): Promise<Response> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
    });
    return response;
  } finally {
    clearTimeout(timeoutId);
  }
}

/**
 * Fetches a URL with exponential backoff retry logic
 * @param url - The URL to fetch
 * @param options - Fetch options
 * @param retryOptions - Retry configuration
 * @returns Parsed JSON response
 * @throws Error after max attempts exceeded
 */
export async function fetchWithRetry<T = any>(
  url: string,
  options?: RequestInit,
  retryOptions?: FetchWithRetryOptions
): Promise<T> {
  const config = { ...DEFAULT_OPTIONS, ...retryOptions };
  let lastError: unknown;

  for (let attempt = 1; attempt <= config.maxAttempts; attempt++) {
    try {
      const response = await fetchWithTimeout(url, options, config.timeout);

      // Check if response is OK
      if (!response.ok) {
        const error = {
          status: response.status,
          statusText: response.statusText,
        };

        const classification = classifyError(error);

        if (!classification.retryable) {
          // Hard error - don't retry
          logRetry({
            engine: 'ats',
            source: config.source,
            attempt,
            status: 'failed',
            error: classification.reason,
            url,
            statusCode: response.status,
          });

          throw new Error(
            `HTTP ${response.status}: ${classification.reason} (URL: ${url})`
          );
        }

        // Soft error - will retry
        lastError = error;

        if (attempt < config.maxAttempts) {
          const delay = calculateDelay(attempt, config.baseDelay, config.maxJitter);

          logRetry({
            engine: 'ats',
            source: config.source,
            attempt,
            status: 'retrying',
            delay_ms: delay,
            error: classification.reason,
            url,
            statusCode: response.status,
          });

          await wait(delay);
          continue;
        } else {
          // Max attempts reached
          logRetry({
            engine: 'ats',
            source: config.source,
            attempt,
            status: 'failed',
            error: `Max attempts reached: ${classification.reason}`,
            url,
            statusCode: response.status,
          });

          throw new Error(
            `Max retry attempts (${config.maxAttempts}) exceeded for ${url}: ${classification.reason}`
          );
        }
      }

      // Success - parse JSON
      const data = await response.json();

      if (attempt > 1) {
        // Log success after retry
        logRetry({
          engine: 'ats',
          source: config.source,
          attempt,
          status: 'success',
          url,
          statusCode: response.status,
        });
      }

      return data as T;
    } catch (error) {
      const classification = classifyError(error);
      lastError = error;

      if (!classification.retryable) {
        // Hard error - don't retry
        logRetry({
          engine: 'ats',
          source: config.source,
          attempt,
          status: 'failed',
          error: classification.reason,
          url,
        });

        throw error;
      }

      // Soft error - will retry
      if (attempt < config.maxAttempts) {
        const delay = calculateDelay(attempt, config.baseDelay, config.maxJitter);

        logRetry({
          engine: 'ats',
          source: config.source,
          attempt,
          status: 'retrying',
          delay_ms: delay,
          error: classification.reason,
          url,
        });

        await wait(delay);
      } else {
        // Max attempts reached
        logRetry({
          engine: 'ats',
          source: config.source,
          attempt,
          status: 'failed',
          error: `Max attempts reached: ${classification.reason}`,
          url,
        });

        throw new Error(
          `Max retry attempts (${config.maxAttempts}) exceeded for ${url}: ${classification.reason}`
        );
      }
    }
  }

  // This should never be reached, but TypeScript needs it
  throw lastError;
}
