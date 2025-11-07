# Cron Jobs Documentation

## Daily Cron Endpoint

The daily cron endpoint runs a complete data pipeline to keep the job board up-to-date.

### Endpoint Details

- **URL**: `/api/cron/daily`
- **Method**: `GET`
- **Authentication**: Token-based (via query parameter or Authorization header)

### Authentication

The endpoint requires a secret token to prevent unauthorized access. Set the `CRON_SECRET` environment variable in Vercel.

**Option 1: Query Parameter**
```
GET https://www.workanywhere.pro/api/cron/daily?token=YOUR_CRON_SECRET
```

**Option 2: Authorization Header**
```
GET https://www.workanywhere.pro/api/cron/daily
Authorization: Bearer YOUR_CRON_SECRET
```

### Pipeline Steps

The daily cron runs the following steps in order:

1. **scrape-remotive** - Scrapes jobs from Remotive API
2. **scrape-remoteok** - Scrapes jobs from RemoteOK API
3. **sync-remoteok-companies** - Creates company records for RemoteOK jobs (REQUIRED)
4. **sync-company-job-count** - Updates job counts for all companies
5. **enrich-jobs** - Enriches job descriptions with AI-generated summaries and perks
6. **enrich-companies** - Enriches company profiles with AI-generated data
7. **enrich-company-domains** - Fetches company domains using Logo.dev API
8. **sync-company-logos** - Syncs company logos from jobs to company records

### Vercel Cron Configuration

Add this to your `vercel.json`:

```json
{
  "crons": [
    {
      "path": "/api/cron/daily",
      "schedule": "0 6 * * *"
    }
  ]
}
```

Or configure via Vercel Dashboard:
- **Schedule**: `0 6 * * *` (runs daily at 06:00 UTC)
- **Path**: `/api/cron/daily?token=YOUR_CRON_SECRET`

### Response Format

**Success (200)**:
```json
{
  "ok": true
}
```

**Error (500)**:
```json
{
  "ok": false,
  "error": "error message"
}
```

**Unauthorized (401)**:
```
Unauthorized
```

### Logging

The endpoint logs each step with timing information:
```
[cron] ▶ scrape-remotive START
[cron] ✅ scrape-remotive DONE in 1234ms
[cron] ▶ scrape-remoteok START
[cron] ✅ scrape-remoteok DONE in 5678ms
...
```

### Environment Variables

Required environment variables (set in Vercel):
- `CRON_SECRET` - Secret token for authentication
- `NEXT_PUBLIC_SUPABASE_URL` - Supabase project URL
- `SUPABASE_SERVICE_ROLE_KEY` - Supabase service role key
- `OPENAI_API_KEY` - OpenAI API key (for enrichment scripts)
- `LOGODEV_SECRET_KEY` - Logo.dev API key (for domain enrichment)

### Manual Execution

You can manually trigger the cron endpoint using `curl`:

```bash
curl "https://www.workanywhere.pro/api/cron/daily?token=YOUR_CRON_SECRET"
```

Or with Authorization header:

```bash
curl -H "Authorization: Bearer YOUR_CRON_SECRET" \
  https://www.workanywhere.pro/api/cron/daily
```

### Individual Scripts

All scripts can still be run individually via npm:

```bash
npm run scrape:remotive
npm run scrape:remoteok
npm run sync:remoteok-companies
npm run sync:company-job-count
npm run enrich:jobs
npm run enrich:companies
npm run enrich:company-domains
npm run sync:company-logos
```

These scripts use the same exported functions (`runXxx()`) that the cron endpoint calls, ensuring consistency.

