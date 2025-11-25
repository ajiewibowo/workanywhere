# Cron Dashboard v1

Comprehensive observability dashboard untuk monitoring cron jobs WorkAnywhere.pro.

## 🚀 Quick Access

**URL:** [/admin/cron-dashboard](http://localhost:3000/admin/cron-dashboard)

**Auth:** Requires admin authentication (same as other /admin pages)

## 📁 Files Created

```
app/
├── admin/
│   └── cron-dashboard/
│       ├── page.tsx                        # Server component dengan auth guard
│       ├── cron-dashboard-client.tsx       # Client component dengan semua logic
│       └── README.md                       # Documentation (this file)
├── api/
│   └── admin/
│       └── cron-logs/
│           └── route.ts                    # API endpoint untuk fetch cron_logs
lib/
└── cron/
    └── types.ts                            # TypeScript types untuk cron logs
```

## 🎯 Features

### 1. **Filter Bar**
- **Search**: Client-side filter untuk cron_name (case-insensitive contains)
- **Time Range**: 24h, 7d, 30d
- **Cron Name Filter**: Dropdown dengan opsi "All crons" + distinct cron names
- **Manual Refresh**: Button untuk fetch ulang data
- **Auto-Refresh Toggle**: ON/OFF switch, interval 30 detik

### 2. **Stats Cards**
- Total Runs
- Success Rate (%)
- Error Rate (%)
- Active Crons (unique count)

### 3. **Last Run Per Cron Table**
- Menampilkan log paling terbaru per cron_name
- Status badge color-coded:
  - Success: Green
  - Error: Red/Warning badge
  - Warn: Yellow/Warning badge
- Duration (ms)
- Timestamp formatted

### 4. **Runtime Trend Chart** (LineChart)
- X-axis: Timestamp
- Y-axis: Duration (ms)
- Menampilkan last 200 data points
- Sorted ascending by created_at

### 5. **Fail Rate Bar Chart**
- X-axis: cron_name
- Y-axis: Fail rate (%)
- Formula: (error_count / total_runs) × 100
- Sorted descending by fail rate (cron paling bermasalah di kiri)

### 6. **Status Distribution Pie Chart**
- Success, Error, Warning, Other
- Menampilkan count dan percentage
- Color-coded sesuai status

## 🔧 Technical Details

### API Endpoint

**Endpoint:** `GET /api/admin/cron-logs`

**Query Parameters:**
- `range`: "24h" | "7d" | "30d" (default: "24h")
- `cron_name`: Optional, filter by specific cron name
- `limit`: Optional, default 1000

**Date Filtering:**
- Uses Node.js Date API for range calculation (NOT SQL expressions)
- Converts range to milliseconds: 24h = 86,400,000ms, 7d = 604,800,000ms, 30d = 2,592,000,000ms
- Calculates: `new Date(Date.now() - durationMs).toISOString()`
- Queries Supabase with: `.gte("created_at", sinceISO)`

**Response:**
```json
{
  "logs": [
    {
      "id": "uuid",
      "cron_name": "string",
      "status": "string",
      "payload": {},
      "duration_ms": 123,
      "created_at": "ISO timestamp"
    }
  ]
}
```

**Auth:** Requires `isAdmin()` check

### Database Schema

Table: `cron_logs`

```sql
CREATE TABLE cron_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cron_name TEXT NOT NULL,
  status TEXT NOT NULL,
  payload JSONB,
  duration_ms INTEGER,
  created_at TIMESTAMPTZ DEFAULT now()
);
```

### Data Flow

```
Supabase (cron_logs table)
    ↓
API Route (/api/admin/cron-logs/route.ts)
    ↓ Query with range filter
    ↓ getSupabaseAdmin()
    ↓
Client Component (cron-dashboard-client.tsx)
    ↓ React state management
    ↓ useMemo for computed data
    ↓ Auto-refresh with useEffect + setInterval
    ↓
Charts & Tables (recharts + shadcn/ui)
```

### State Management

**useState:**
- `logs`: CronLog[]
- `loading`: boolean
- `error`: string | null
- `lastUpdated`: Date | null
- `range`: CronLogRange
- `selectedCronName`: string
- `searchText`: string
- `autoRefresh`: boolean

**useMemo computations:**
- `filteredLogs`: Client-side search filter
- `uniqueCronNames`: Distinct cron names for dropdown
- `lastRunsPerCron`: Latest log per cron
- `runtimeTrendData`: Time series untuk line chart
- `failRateData`: Fail rate breakdown per cron
- `statusDistribution`: Status counts & percentages

### UI Components Used

From `@/app/components/ui`:
- Card, CardHeader, CardTitle, CardContent, CardDescription
- Button
- Input
- Select, SelectContent, SelectItem, SelectTrigger, SelectValue
- Badge

From `recharts`:
- LineChart, Line
- BarChart, Bar
- PieChart, Pie, Cell
- XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer

From `lucide-react`:
- RefreshCw
- Power, PowerOff

## 🎨 Styling

- **Container**: max-w-6xl mx-auto (≈1152px, ~75% of standard viewport)
- **Grid Layout**:
  - Stats cards: 1-4 columns responsive
  - Main content: 3-column grid (left: tables, right: charts)
- **Color Scheme**:
  - Success: Green (#16a34a)
  - Error: Red (#ef4444)
  - Warning: Yellow (#f59e0b)
  - Other: Gray
- **Responsive**: Mobile-first with md/lg breakpoints
- **Spacing**: px-4 horizontal padding, py-10 vertical, space-y-6 between sections

## 🔐 Security

- Admin authentication via `isAdmin()` server action
- Protected at both page level (server component) dan API level
- Uses Supabase admin client dengan service role key untuk bypass RLS

## 🚀 Usage

### 1. Access Dashboard
```
http://localhost:3000/admin/cron-dashboard
```

### 2. Filter Data
- Select time range (24h, 7d, 30d)
- Select specific cron atau "All crons"
- Search by cron name (client-side filter)

### 3. Monitor
- Check last run status per cron
- Analyze runtime trends
- Identify crons dengan fail rate tinggi
- View status distribution

### 4. Auto-Refresh
- Toggle ON untuk auto-refresh setiap 30 detik
- Toggle OFF untuk manual control
- Click refresh button untuk fetch on-demand

## 📊 Example Queries

### API Usage

```javascript
// Fetch last 24 hours, all crons
fetch('/api/admin/cron-logs?range=24h')

// Fetch last 7 days, specific cron
fetch('/api/admin/cron-logs?range=7d&cron_name=daily-job-sync')

// Fetch with custom limit
fetch('/api/admin/cron-logs?range=30d&limit=5000')
```

## 🔄 Integration with Existing Crons

To log cron executions to the dashboard, use the helper from [lib/discord/cronLog.ts](../../../lib/discord/cronLog.ts):

```typescript
import { logCronExecution } from '@/lib/discord/cronLog';

async function myCronJob() {
  const startTime = Date.now();

  try {
    // Your cron logic here
    await someWork();

    const duration = Date.now() - startTime;
    await logCronExecution({
      cronName: 'my-cron-job',
      status: 'success',
      durationMs: duration,
      payload: { /* optional metadata */ }
    });
  } catch (error) {
    const duration = Date.now() - startTime;
    await logCronExecution({
      cronName: 'my-cron-job',
      status: 'error',
      durationMs: duration,
      payload: { error: error.message }
    });
  }
}
```

## 🐛 Troubleshooting

### No data showing
- Check if cron_logs table exists and has data
- Verify Supabase connection (check .env variables)
- Check browser console for API errors

### TypeScript errors
- Run `npx tsc --noEmit --skipLibCheck`
- Ensure all types from `@/lib/cron/types` are imported

### Charts not rendering
- Verify recharts is installed: `pnpm list recharts`
- Check browser console for recharts errors
- Ensure data format matches chart expectations

### Auto-refresh not working
- Check that autoRefresh state is true
- Verify no errors in fetchLogs()
- Check network tab for API calls every 30s

## 📝 Future Enhancements (v2)

- [ ] Real-time updates dengan Supabase Realtime
- [ ] Alert thresholds (notify when fail rate > X%)
- [ ] Export data (CSV, JSON)
- [ ] Historical comparison (week-over-week)
- [ ] Cron scheduling visualization
- [ ] Log detail modal dengan payload inspection
- [ ] Retry failed crons from UI
- [ ] Custom date range picker
- [ ] Cron performance metrics (p50, p95, p99)
- [ ] Dark/light mode optimized colors

---

**Built with:** Next.js 16, React 19, TypeScript, Tailwind CSS, shadcn/ui, recharts, Supabase
