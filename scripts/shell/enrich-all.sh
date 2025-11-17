#!/usr/bin/env bash
set -euo pipefail

# cd ke root project (file ini ada di scripts/shell)
cd "$(dirname "$0")/../.."

echo "[enrich-all.sh] $(date -Iseconds) ▶ Start enrichment (all sources)"

npm run enrich:ashby
npm run enrich:greenhouse
npm run enrich:jobicy
npm run enrich:remotive
npm run enrich:remoteok
npm run enrich:wwr

echo "[enrich-all.sh] $(date -Iseconds) ✅ Done enrichment (all sources)"

