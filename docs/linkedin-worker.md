# LinkedIn Worker - Social Media Automation

## Overview

The LinkedIn Worker is a cron-based automation system that processes queued LinkedIn posts and sends them via Buffer's API.

## Architecture

### Components

1. **Database Table**: `social_post_queue`
   - Stores posts scheduled for LinkedIn and Twitter
   - Tracks status (pending, sent, failed)
   - Records Buffer update IDs for reference

2. **Queue Helper**: `lib/social/queue.ts`
   - `queueSocialPost()` - Insert posts into the queue

3. **Buffer Client**: `lib/social/bufferClient.ts`
   - `sendToBufferLinkedIn()` - Send posts to LinkedIn via Buffer API

4. **Worker Script**: `cli/linkedin-worker.ts`
   - Processes pending LinkedIn posts
   - Updates post status after sending
   - Handles errors gracefully

5. **Seeder Script**: `cli/seed-linkedin-posts.ts`
   - Populate queue with initial seed posts

## Usage

### Running the Worker Manually

```bash
npm run linkedin:worker
# or
tsx cli/linkedin-worker.ts
```

### Seeding Posts

```bash
npm run seed:linkedin-posts
# or
tsx cli/seed-linkedin-posts.ts
```

### Queueing Posts Programmatically

```typescript
import { queueSocialPost } from "@/lib/social/queue";

await queueSocialPost({
  platform: "linkedin",
  content: "Your LinkedIn post content here...",
  scheduledFor: new Date("2025-12-01T10:00:00Z"),
});
```

## Environment Variables

Add these to your `.env.local`:

```bash
# Required
BUFFER_ACCESS_TOKEN=your_buffer_access_token_here
BUFFER_LINKEDIN_PROFILE_ID=your_buffer_linkedin_profile_id_here

# Optional
BUFFER_API_BASE_URL=https://api.bufferapp.com/1
LINKEDIN_WORKER_BATCH_LIMIT=5
LINKEDIN_WORKER_ENABLED=true
```

### Getting Buffer Credentials

1. **Access Token**:
   - Go to https://buffer.com/developers/apps
   - Create or select your app
   - Generate an access token

2. **Profile ID**:
   - Use Buffer API to list profiles: `GET /profiles.json`
   - Find your LinkedIn profile ID from the response

## Cron Setup

### Example Cron Entry (Linux/VPS)

Run the worker every 30 minutes:

```bash
*/30 * * * * cd /opt/workanywhere-worker && npm run linkedin:worker >> /var/log/wa-linkedin-bot.log 2>&1
```

### Alternative Schedules

**Every hour:**
```bash
0 * * * * cd /opt/workanywhere-worker && npm run linkedin:worker >> /var/log/wa-linkedin-bot.log 2>&1
```

**Twice daily (9 AM and 5 PM):**
```bash
0 9,17 * * * cd /opt/workanywhere-worker && npm run linkedin:worker >> /var/log/wa-linkedin-bot.log 2>&1
```

**Every 15 minutes (aggressive):**
```bash
*/15 * * * * cd /opt/workanywhere-worker && npm run linkedin:worker >> /var/log/wa-linkedin-bot.log 2>&1
```

### Pausing the Worker

To temporarily disable the worker without removing the cron job:

```bash
# Set in your .env.local
LINKEDIN_WORKER_ENABLED=false
```

## Database Schema

```sql
create table public.social_post_queue (
  id uuid primary key default gen_random_uuid(),
  platform text not null check (platform in ('linkedin', 'twitter')),
  content text not null,
  scheduled_for timestamptz not null,
  status text not null check (status in ('pending', 'sent', 'failed')) default 'pending',
  buffer_update_id text,
  error text,
  created_at timestamptz not null default now()
);

create index idx_social_post_queue_platform_status_scheduled_for
  on public.social_post_queue (platform, status, scheduled_for);
```

## Monitoring

### Check Queue Status

```sql
-- View pending posts
SELECT * FROM social_post_queue
WHERE platform = 'linkedin'
  AND status = 'pending'
ORDER BY scheduled_for;

-- Count by status
SELECT status, COUNT(*)
FROM social_post_queue
WHERE platform = 'linkedin'
GROUP BY status;

-- Failed posts with errors
SELECT id, content, error, created_at
FROM social_post_queue
WHERE platform = 'linkedin'
  AND status = 'failed';
```

### Logs

Worker logs include:
- `[linkedin_worker]` - Worker status and progress
- `[buffer]` - Buffer API calls
- `[social_queue]` - Queue operations

Example log output:
```
[linkedin_worker] Start processing queue...
[linkedin_worker] Found 3 pending posts to process
[linkedin_worker] Processing post id=abc123 scheduled_for=2025-11-28T10:00:00Z
[buffer] Sending post to LinkedIn (scheduled: 2025-11-28T10:00:00Z)
[buffer] Created update xyz789
[linkedin_worker] Marked post id=abc123 as sent (buffer_update_id=xyz789)
[linkedin_worker] Done processing batch.
```

## Troubleshooting

### Worker finds no posts

- Check that posts are scheduled in the past: `scheduled_for <= NOW()`
- Verify posts have `status = 'pending'`
- Ensure `platform = 'linkedin'`

### Buffer API errors

- Verify `BUFFER_ACCESS_TOKEN` is valid
- Check `BUFFER_LINKEDIN_PROFILE_ID` matches your LinkedIn profile
- Review Buffer API rate limits (typically 60 requests/hour for free plan)

### Posts marked as failed

- Check the `error` column in the database
- Review worker logs for detailed error messages
- Common issues:
  - Invalid credentials
  - Network timeouts
  - Buffer API rate limits
  - Malformed post content

## Future Enhancements

- [ ] Support Twitter posting
- [ ] Add retry logic for failed posts
- [ ] Implement rate limiting to respect Buffer quotas
- [ ] Add Discord notifications for worker runs
- [ ] Support media attachments (images, links)
- [ ] Build admin UI for queue management
