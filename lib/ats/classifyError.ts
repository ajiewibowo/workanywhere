/**
 * Error classification for retry logic
 */

export interface ErrorClassification {
  retryable: boolean;
  reason: string;
}

/**
 * Classifies errors to determine if they should be retried
 * @param error - The error to classify (can be Error, Response, or unknown)
 * @returns Classification indicating if the error is retryable and why
 */
export function classifyError(error: unknown): ErrorClassification {
  // Timeout errors
  if (error instanceof Error) {
    const message = error.message.toLowerCase();

    if (message.includes('timeout') || message.includes('timed out')) {
      return {
        retryable: true,
        reason: 'Network timeout',
      };
    }

    if (message.includes('econnreset') || message.includes('econnrefused')) {
      return {
        retryable: true,
        reason: 'Connection error',
      };
    }

    if (message.includes('network') || message.includes('fetch failed')) {
      return {
        retryable: true,
        reason: 'Network error',
      };
    }
  }

  // HTTP Response errors
  if (typeof error === 'object' && error !== null && 'status' in error) {
    const status = (error as { status: number }).status;

    // Soft errors (retryable)
    const softErrors = [408, 429, 500, 502, 503, 504];
    if (softErrors.includes(status)) {
      const reasons: Record<number, string> = {
        408: 'Request timeout',
        429: 'Rate limited',
        500: 'Internal server error',
        502: 'Bad gateway',
        503: 'Service unavailable',
        504: 'Gateway timeout',
      };
      return {
        retryable: true,
        reason: reasons[status] || `HTTP ${status}`,
      };
    }

    // Hard errors (non-retryable)
    const hardErrors = [400, 401, 403, 404, 422];
    if (hardErrors.includes(status)) {
      const reasons: Record<number, string> = {
        400: 'Bad request',
        401: 'Unauthorized',
        403: 'Forbidden',
        404: 'Not found',
        422: 'Unprocessable entity',
      };
      return {
        retryable: false,
        reason: reasons[status] || `HTTP ${status}`,
      };
    }

    // Other HTTP errors - default to retryable for server errors (5xx)
    if (status >= 500) {
      return {
        retryable: true,
        reason: `HTTP ${status} (server error)`,
      };
    }

    // Client errors (4xx) - default to non-retryable
    if (status >= 400) {
      return {
        retryable: false,
        reason: `HTTP ${status} (client error)`,
      };
    }
  }

  // Unknown errors - default to non-retryable
  return {
    retryable: false,
    reason: error instanceof Error ? error.message : 'Unknown error',
  };
}
