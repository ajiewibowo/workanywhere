import { isAdmin } from "@/lib/auth/isAdmin";
import {
  getGlobalJobStats,
  getJobsTimeSeries,
  getRoleMix,
  getRegionBreakdown,
  getSourceBreakdown,
} from "@/lib/intel/jobs";
import {
  buildJobIntelSummaryText,
  buildLinkedInPostText,
} from "@/lib/intel/summary";

export async function GET(req: Request) {
  if (!(await isAdmin())) {
    return new Response("Unauthorized", { status: 401 });
  }

  const url = new URL(req.url);
  const daysParam = url.searchParams.get("days") ?? "30";
  const rangeDays = Number.isNaN(Number(daysParam))
    ? 30
    : Number(daysParam);

  const [global, timeseries, roleMix, regions, sources] = await Promise.all([
    getGlobalJobStats(),
    getJobsTimeSeries(rangeDays),
    getRoleMix(),
    getRegionBreakdown(),
    getSourceBreakdown(),
  ]);

  const input = {
    global,
    timeseries,
    roleMix,
    regions,
    sources,
    rangeDays,
  };

  const summaryText = buildJobIntelSummaryText(input);
  const linkedinText = buildLinkedInPostText(input);

  return Response.json({
    summaryText,
    linkedinText,
  });
}

