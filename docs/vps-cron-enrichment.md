# VPS Cron Setup untuk Enrichment Jobs

Dokumentasi ini menjelaskan cara setup cron job di VPS (Debian/Ubuntu) untuk menjalankan enrichment jobs secara otomatis.

## Tujuan

File ini berisi contoh setup cron untuk menjalankan enrichment jobs di VPS. Enrichment jobs akan memperkaya data job posting dengan AI-generated summary, perks, dan skills.

## Asumsi

- Path project di server: `/home/ajie/workanywhere`
- Server menggunakan timezone lokal (bukan UTC)
- Project sudah di-clone dan dependencies sudah di-install (`npm install`)
- File `.env.local` sudah dikonfigurasi dengan environment variables yang diperlukan

## Manual Testing

Sebelum setup cron, test dulu secara manual:

```bash
cd /home/ajie/workanywhere
npm run enrich:ashby
```

Atau untuk semua sources:

```bash
npm run enrich:all
```

## Setup Cron per Source

Contoh cron entries untuk menjalankan enrichment per source pada waktu berbeda:

```cron
# Enrich Ashby setiap hari jam 02:00
0 2 * * * cd /home/ajie/workanywhere && npm run enrich:ashby >> logs/enrich-ashby.log 2>&1

# Enrich Greenhouse setiap hari jam 02:30
30 2 * * * cd /home/ajie/workanywhere && npm run enrich:greenhouse >> logs/enrich-greenhouse.log 2>&1

# Enrich Jobicy setiap hari jam 03:00
0 3 * * * cd /home/ajie/workanywhere && npm run enrich:jobicy >> logs/enrich-jobicy.log 2>&1

# Enrich Remotive setiap hari jam 03:30
30 3 * * * cd /home/ajie/workanywhere && npm run enrich:remotive >> logs/enrich-remotive.log 2>&1

# Enrich RemoteOK setiap hari jam 04:00
0 4 * * * cd /home/ajie/workanywhere && npm run enrich:remoteok >> logs/enrich-remoteok.log 2>&1

# Enrich WWR setiap hari jam 04:30
30 4 * * * cd /home/ajie/workanywhere && npm run enrich:wwr >> logs/enrich-wwr.log 2>&1
```

**Catatan:** Pastikan folder `logs/` sudah dibuat sebelum menjalankan cron:

```bash
mkdir -p /home/ajie/workanywhere/logs
```

## Setup Cron dengan Shell Script (Alternatif)

Alternatif yang lebih sederhana: gunakan shell script `scripts/shell/enrich-all.sh` untuk menjalankan semua sources sekaligus.

```cron
# Enrich semua sources setiap hari jam 02:00
0 2 * * * cd /home/ajie/workanywhere && bash scripts/shell/enrich-all.sh >> logs/enrich-all.log 2>&1
```

**Keuntungan:**
- Satu cron entry untuk semua sources
- Lebih mudah di-maintain
- Semua sources diproses sequential dalam satu run

**Kekurangan:**
- Semua sources harus selesai dalam satu window waktu
- Kalau satu source error, bisa affect yang lain (tapi script sudah pakai `set -euo pipefail` untuk fail-fast)

## Cara Edit Crontab

1. Edit crontab:
   ```bash
   crontab -e
   ```

2. Tambahkan entries sesuai kebutuhan (pilih salah satu: per-source atau menggunakan shell script)

3. Simpan dan exit (di nano: `Ctrl+X`, lalu `Y`, lalu `Enter`)

4. Verifikasi crontab sudah tersimpan:
   ```bash
   crontab -l
   ```

## Setup Shell Script (Opsional)

Jika menggunakan shell script `enrich-all.sh`, pastikan file executable:

```bash
chmod +x /home/ajie/workanywhere/scripts/shell/enrich-all.sh
```

## Monitoring

Log files akan tersimpan di:
- `logs/enrich-ashby.log`
- `logs/enrich-greenhouse.log`
- `logs/enrich-jobicy.log`
- `logs/enrich-remotive.log`
- `logs/enrich-remoteok.log`
- `logs/enrich-wwr.log`
- `logs/enrich-all.log` (jika menggunakan shell script)

Untuk melihat log terakhir:

```bash
tail -f /home/ajie/workanywhere/logs/enrich-all.log
```

## Troubleshooting

### Cron tidak jalan

1. Cek apakah cron service running:
   ```bash
   sudo systemctl status cron
   ```

2. Cek log cron:
   ```bash
   grep CRON /var/log/syslog
   ```

3. Pastikan path absolute digunakan di crontab atau `cd` ke directory yang benar

### Permission denied

Pastikan user yang menjalankan cron punya permission untuk:
- Read/write di project directory
- Execute npm/node
- Write ke logs directory

### Environment variables tidak ter-load

Pastikan `.env.local` ada di root project dan berisi semua required variables:
- `OPENAI_API_KEY`
- `NEXT_PUBLIC_SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`

Script CLI sudah otomatis load `.env.local` via `dotenv`, jadi tidak perlu export manual di crontab.

