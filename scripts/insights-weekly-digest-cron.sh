#!/usr/bin/env bash

# Weekly Insights Digest ke Discord
# Menjalankan CLI: pnpm insights:weekly-digest
#
# Setup di VPS:
# 1. Copy file ini ke /opt/workanywhere-worker/insights-weekly-digest-cron.sh
# 2. chmod +x /opt/workanywhere-worker/insights-weekly-digest-cron.sh
# 3. Tambahkan ke crontab:
#    0 9 * * MON /opt/workanywhere-worker/insights-weekly-digest-cron.sh
#
# Catatan:
# - Script ini dijalankan setiap Senin jam 09:00 UTC (16:00 WIB)
# - Pastikan DISCORD_INSIGHTS_WEBHOOK_URL sudah di-set di .env.local
# - Log akan tersimpan di /opt/workanywhere-worker/logs/

set -euo pipefail

cd /opt/workanywhere-worker/workanywhere

export NODE_ENV=production

LOG_DIR="/opt/workanywhere-worker/logs"
mkdir -p "$LOG_DIR"

LOG_FILE="$LOG_DIR/insights-weekly-digest-$(date +%F).log"

echo "==== $(date -Iseconds) – START insights:weekly-digest ====" >> "$LOG_FILE"

pnpm insights:weekly-digest >> "$LOG_FILE" 2>&1

echo "==== $(date -Iseconds) – DONE insights:weekly-digest ====" >> "$LOG_FILE"
echo "" >> "$LOG_FILE"

