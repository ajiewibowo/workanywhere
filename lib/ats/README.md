# ATS Retry/Backoff v2

Production-ready ATS ingestion engine with exponential backoff, concurrency control, and structured logging.

## Architecture

```
lib/ats/
├── fetchWithRetry.ts    # Core retry wrapper with exponential backoff
├── classifyError.ts     # Error classification (soft vs hard errors)
├── delay.ts             # Simple delay utility
├── limit.ts             # Concurrency limiter (p-limit pattern)
├── greenhouseClient.ts  # Greenhouse ATS client
├── leverClient.ts       # Lever ATS client
├── workableClient.ts    # Workable ATS client
├── ashbyClient.ts       # Ashby ATS client
└── jobicyClient.ts      # Jobicy API client
```

## Features

### 1. Exponential Backoff with Jitter

```typescript
delay = baseDelay * 2^(attempt - 1) + jitter
```

- **Base delay**: 1000ms (1 second)
- **Max attempts**: 5 (configurable)
- **Jitter**: Random 0-200ms to prevent thundering herd
- **Example delays**:
  - Attempt 1: 1000-1200ms
  - Attempt 2: 2000-2200ms
  - Attempt 3: 4000-4200ms
  - Attempt 4: 8000-8200ms
  - Attempt 5: 16000-16200ms

### 2. Error Classification

**Soft Errors (Retryable)**:
- Network timeouts
- HTTP 408 (Request Timeout)
- HTTP 429 (Rate Limited)
- HTTP 500 (Internal Server Error)
- HTTP 502 (Bad Gateway)
- HTTP 503 (Service Unavailable)
- HTTP 504 (Gateway Timeout)
- Connection errors (ECONNRESET, ECONNREFUSED)

**Hard Errors (Non-Retryable)**:
- HTTP 400 (Bad Request)
- HTTP 401 (Unauthorized)
- HTTP 403 (Forbidden)
- HTTP 404 (Not Found)
- HTTP 422 (Unprocessable Entity)

### 3. Structured Logging

All retry attempts are logged with structured JSON:

```json
{
  "timestamp": "2025-01-15T10:30:00.000Z",
  "engine": "ats",
  "source": "greenhouse",
  "attempt": 2,
  "status": "retrying",
  "delay_ms": 2100,
  "error": "Service unavailable",
  "url": "https://...",
  "statusCode": 503
}
```

**Status values**:
- `retrying`: Soft error, will retry
- `failed`: Hard error or max attempts reached
- `success`: Succeeded after retry

### 4. Concurrency Control

```typescript
import { limit, createLimit } from './lib/ats/limit';

// Use default limit (5 concurrent, configurable via ATS_MAX_CONCURRENCY)
const results = await Promise.all(
  companies.map(company =>
    limit(() => fetchJobs(company))
  )
);

// Or create custom limit
const customLimit = createLimit(10);
```

**Environment variable**:
```bash
ATS_MAX_CONCURRENCY=5  # Default: 5
```

## Usage

### Basic Retry Wrapper

```typescript
import { fetchWithRetry } from './lib/ats/fetchWithRetry';

// Simple fetch with retry
const data = await fetchWithRetry(
  'https://api.example.com/jobs',
  {
    headers: { 'Authorization': 'Bearer token' }
  },
  {
    source: 'greenhouse',
    maxAttempts: 5,
    baseDelay: 1000,
    timeout: 30000
  }
);
```

### Provider Clients

```typescript
import { fetchGreenhouseJobs } from './lib/ats/greenhouseClient';
import { fetchLeverJobs } from './lib/ats/leverClient';
import { fetchWorkableJobs } from './lib/ats/workableClient';
import { fetchAshbyJobs } from './lib/ats/ashbyClient';
import { fetchJobicyJobs } from './lib/ats/jobicyClient';

// Fetch jobs from Greenhouse
const greenhouseJobs = await fetchGreenhouseJobs(
  'https://boards-api.greenhouse.io/v1/boards/company'
);

// Fetch jobs from Lever
const leverJobs = await fetchLeverJobs(
  'https://jobs.lever.co/company?mode=json'
);
```

### With Concurrency Control

```typescript
import { limit } from './lib/ats/limit';
import { fetchGreenhouseJobs } from './lib/ats/greenhouseClient';

const companies = [
  { name: 'Company A', url: 'https://...' },
  { name: 'Company B', url: 'https://...' },
  // ... more companies
];

// Fetch all companies with max 5 concurrent requests
const results = await Promise.all(
  companies.map(company =>
    limit(async () => {
      try {
        return await fetchGreenhouseJobs(company.url);
      } catch (error) {
        console.error(`Failed to fetch ${company.name}:`, error);
        return [];
      }
    })
  )
);
```

### Error Classification

```typescript
import { classifyError } from './lib/ats/classifyError';

try {
  await fetchJobs();
} catch (error) {
  const classification = classifyError(error);

  if (classification.retryable) {
    console.log(`Retryable error: ${classification.reason}`);
    // Could retry manually if needed
  } else {
    console.error(`Non-retryable error: ${classification.reason}`);
    // Don't retry, handle error
  }
}
```

## Testing

Run the test suite:

```bash
npx tsx scripts/test-ats-retry.ts
```

Tests cover:
- ✅ Success scenarios
- ✅ Retryable errors (503, 429, timeout)
- ✅ Non-retryable errors (404, 401)
- ✅ Exponential backoff calculation
- ✅ Concurrency limiting
- ✅ Error classification
- ✅ Delay function timing

## Integration with sync-ats.ts

The main sync script ([scripts/sync-ats.ts](../../scripts/sync-ats.ts)) integrates all components:

1. **Fetches ATS company configs** from Supabase
2. **Processes each company** using provider clients
3. **Applies concurrency limits** (default 5 concurrent)
4. **Handles retries automatically** via fetchWithRetry
5. **Logs all attempts** with structured logging
6. **Tracks success/failure** and sends Discord notifications

## Configuration

### Environment Variables

```bash
# Concurrency
ATS_MAX_CONCURRENCY=5              # Max concurrent ATS requests (default: 5)

# Limits
ATS_MAX_JOBS_PER_COMPANY=200       # Max jobs per company per run (default: 200)
ATS_MAX_TOTAL_JOBS_PER_RUN=200     # Max total jobs per run (default: 200)

# Supabase (required)
NEXT_PUBLIC_SUPABASE_URL=https://...
SUPABASE_SERVICE_ROLE_KEY=...
```

### Retry Configuration

Default values in [fetchWithRetry.ts](fetchWithRetry.ts):

```typescript
{
  maxAttempts: 5,       // Max retry attempts
  baseDelay: 1000,      // Base delay in ms
  maxJitter: 200,       // Max jitter in ms
  timeout: 30000,       // Request timeout in ms
  source: 'unknown'     // Source name for logging
}
```

Override per request:

```typescript
await fetchWithRetry(url, options, {
  maxAttempts: 3,
  baseDelay: 500,
  timeout: 60000,
  source: 'custom-source'
});
```

## Logging

### Log Levels

- **console.log**: Success after retry
- **console.warn**: Retrying after soft error
- **console.error**: Failed (hard error or max attempts)

### Log Format

```typescript
{
  timestamp: string,      // ISO 8601
  engine: 'ats',         // Always 'ats'
  source: string,        // Provider name (greenhouse, lever, etc.)
  attempt: number,       // Attempt number (1-5)
  status: string,        // 'retrying' | 'failed' | 'success'
  delay_ms?: number,     // Delay before next retry (only for 'retrying')
  error?: string,        // Error reason
  url?: string,          // Request URL (sanitized)
  statusCode?: number    // HTTP status code (if applicable)
}
```

### Example Logs

**Retry attempt**:
```json
[ATS Retry] {
  "timestamp": "2025-01-15T10:30:00.000Z",
  "engine": "ats",
  "source": "greenhouse",
  "attempt": 2,
  "status": "retrying",
  "delay_ms": 2100,
  "error": "Service unavailable",
  "url": "https://boards-api.greenhouse.io/v1/boards/company/jobs",
  "statusCode": 503
}
```

**Success after retry**:
```json
[ATS Retry] {
  "timestamp": "2025-01-15T10:30:02.100Z",
  "engine": "ats",
  "source": "greenhouse",
  "attempt": 3,
  "status": "success",
  "url": "https://boards-api.greenhouse.io/v1/boards/company/jobs",
  "statusCode": 200
}
```

**Failed (hard error)**:
```json
[ATS Retry] {
  "timestamp": "2025-01-15T10:30:00.000Z",
  "engine": "ats",
  "source": "greenhouse",
  "attempt": 1,
  "status": "failed",
  "error": "Not found",
  "url": "https://boards-api.greenhouse.io/v1/boards/invalid",
  "statusCode": 404
}
```

## Best Practices

1. **Always use provider clients**: Don't call fetchWithRetry directly for ATS sources
2. **Use concurrency limits**: Prevents overwhelming external APIs
3. **Monitor logs**: Watch for patterns of failures
4. **Set reasonable timeouts**: 30s default is usually sufficient
5. **Handle company-level errors**: Don't let one bad company crash the entire sync
6. **Use environment variables**: Configure limits based on environment

## Troubleshooting

### High retry rates
- Check if the ATS provider is having issues
- Verify API credentials are valid
- Consider reducing concurrency

### Timeout errors
- Increase timeout: `timeout: 60000`
- Check network connectivity
- Verify ATS endpoint is responding

### Rate limiting (429)
- Reduce concurrency: `ATS_MAX_CONCURRENCY=3`
- Increase base delay: `baseDelay: 2000`
- Contact ATS provider about rate limits

### Consistent failures
- Check error classification logs
- Verify endpoint URLs are correct
- Ensure API keys/credentials are valid
- Test endpoint manually with curl

## Future Improvements

- [ ] Add circuit breaker pattern
- [ ] Implement request caching
- [ ] Add metrics collection (Prometheus)
- [ ] Support custom retry strategies per provider
- [ ] Add request/response logging (debug mode)
- [ ] Implement adaptive backoff based on provider health
