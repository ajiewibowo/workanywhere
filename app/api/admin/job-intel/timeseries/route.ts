import { getJobsTimeSeries } from "@/lib/intel/jobs";
import { isAdmin } from "@/lib/auth/isAdmin";

export async function GET(req: Request) {
  if (!(await isAdmin())) {
    return new Response("Unauthorized", { status: 401 });
  }

  const url = new URL(req.url);
  const daysParam = url.searchParams.get("days") ?? "30";
  const roleParam = url.searchParams.get("role") ?? "all";

  const days = Number.isNaN(Number(daysParam)) ? 30 : Number(daysParam);
  const roleCategory = roleParam === "all" ? undefined : roleParam;

  const data = await getJobsTimeSeries(days, roleCategory);

  return Response.json({ data });
}

