# 🕒 WorkAnywhere.pro Cron Jobs Overview

All scheduled background tasks are managed via **Vercel Cron** (`vercel.json`) and executed using lightweight **Next.js API routes** under `/app/api/cron`. Each route logs to **Discord** via `logCronToDiscord` and uses a shared secret token for security.

Timezone: **UTC**  (Jakarta = UTC+7)

---

## 🗓️ Cron Schedule Summary

| Schedule (UTC) | Local (WIB) | Route                        | Description                                                                    | Avg Runtime | Discord Log             |
| -------------- | ----------- | ---------------------------- | ------------------------------------------------------------------------------ | ----------- | ----------------------- |
| `0 6 * * *`    | 13:00 daily | `/api/cron/daily`            | ✅ Heartbeat only — confirms uptime & logging.                                  | <1s         | 🟢 NOOP log             |
| `0 9 * * 0`    | 16:00 Sun   | `/api/cron/weekly`           | Enrich up to 50 company domains via Logo.dev and sync missing logos from jobs. | ~2s         | 🟢 START / DONE summary |
| `0 20 * * *`   | 03:00+1     | `/api/cron/sync-remotive`    | Fetch latest jobs from Remotive API.                                           | ~50s        | 🟢 START / DONE         |
| `10 20 * * *`  | 03:10+1     | `/api/cron/sync-remoteok`    | Fetch & normalize jobs from RemoteOK.                                          | ~25s        | 🟢 START / DONE         |
| `20 20 * * *`  | 03:20+1     | `/api/cron/sync-wwr`         | Scrape We Work Remotely RSS feed.                                              | ~25s        | 🟢 START / DONE         |
| `30 20 * * *`  | 03:30+1     | `/api/cron/sync`             | Sync ATS feeds (Greenhouse, Ashby, etc.).                                      | ~120–150s   | 🟢 START / DONE         |
| `40 20 * * *`  | 03:40+1     | `/api/cron/dedup`            | Remove duplicate job records.                                                  | ~10s        | 🟢 START / DONE         |
| `50 20 * * *`  | 03:50+1     | `/api/cron/enrich-jobs`      | Enrich job metadata (locations, tags, etc.).                                   | ~30s        | 🟢 START / DONE         |
| `0 21 * * *`   | 04:00+1     | `/api/cron/enrich`           | Final enrichment and data polishing.                                           | ~60s        | 🟢 START / DONE         |
| `10 21 * * *`  | 04:10+1     | `/api/cron/health`           | Checks Supabase, sitemap, and cron health endpoints.                           | ~5s         | 🟢 START / DONE         |
| `0 21 * * 0`   | 04:00 Sun   | `/api/cron/cleanup-old-jobs` | Deletes stale job postings older than N days.                                  | ~5s         | 🟢 START / DONE         |

---

## 🧩 Logging & Monitoring

* All cron routes send execution logs to **Discord** via `logCronToDiscord()`.
* Daily & Weekly also send **step summaries** via `sendCronSummaryToDiscord()`.
* Failures automatically include:

  * `Status: ERROR`
  * Duration & timestamp metadata
* All routes return structured JSON with `ok`, `route`, `durationMs`, and error info.
* Every task is lightweight and runs well below **Vercel's 300s limit**.

---

## ⚙️ Design Principles

* **Granular Tasks** → Each cron handles one job type only.
* **Bounded Runtime** → Hard limits (MAX_TOTAL, MAX_PER_RUN) ensure short duration.
* **Idempotent** → Safe to re-run (via Supabase `upsert`).
* **Observable** → Logs appear in Discord + Vercel Function Logs.
* **Secure** → All endpoints protected with shared `?secret=my-super-secret-cron-token-93dkf02`.

---

## 🔍 Example Discord Logs

### ✅ Daily (Heartbeat)

```
🕒 Cron: /api/cron/daily
Status: NOOP
Env: production
Meta:
{
  "message": "Daily cron is now a lightweight heartbeat only.",
  "timestamp": "2025-11-10T06:50:20.889Z"
}
```

### ✅ Weekly (Maintenance)

```
🕒 Cron: /api/cron/weekly
Status: START
Env: production
Meta:
{
  "timestamp": "2025-11-10T06:58:45.988Z"
}
✅ [cron/weekly] OK (2/2 steps OK)
• enrich-company-domains: ✅ (0.3s)
• sync-company-logos: ✅ (1.5s)
🕒 Cron: /api/cron/weekly
Status: DONE
Env: production
Meta:
{
  "durationMs": 1916,
  "timestamp": "2025-11-10T06:58:48.015Z",
  "allOk": true
}
```
