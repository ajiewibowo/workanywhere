import { isAdmin } from "@/lib/auth/isAdmin";
import {
  getJobsTimeSeries,
  getTopSkills,
  getRegionBreakdown,
  getSourceBreakdown,
} from "@/lib/intel/jobs";

function csvRow(cells: (string | number)[]): string {
  return cells
    .map((cell) =>
      `"${String(cell ?? "")
        .replace(/"/g, '""')
        .replace(/\r?\n/g, " ")}"`
    )
    .join(",");
}

export async function GET(req: Request) {
  if (!(await isAdmin())) {
    return new Response("Unauthorized", { status: 401 });
  }

  const url = new URL(req.url);
  const kind = url.searchParams.get("kind") ?? "timeseries";
  const daysParam = url.searchParams.get("days") ?? "30";
  const roleParam = url.searchParams.get("role") ?? "all";

  const days = Number.isNaN(Number(daysParam)) ? 30 : Number(daysParam);
  const roleCategory = roleParam === "all" ? undefined : roleParam;

  let filename = `job-intel-${kind}.csv`;
  let lines: string[] = [];

  if (kind === "timeseries") {
    const data = await getJobsTimeSeries(days, roleCategory);
    lines.push(csvRow(["date", "count"]));
    for (const row of data) {
      lines.push(csvRow([row.day, row.count]));
    }
    filename = `jobs-timeseries-${days}d${roleCategory ? `-${roleCategory}` : ""}.csv`;
  } else if (kind === "skills") {
    const skills = await getTopSkills(200);
    lines.push(csvRow(["skill", "job_count"]));
    for (const s of skills) {
      lines.push(csvRow([s.skill, s.count]));
    }
    filename = "job-intel-skills.csv";
  } else if (kind === "region") {
    const regions = await getRegionBreakdown();
    lines.push(csvRow(["region", "open_jobs", "new_jobs_30d"]));
    for (const r of regions) {
      lines.push(csvRow([r.region, r.openJobs, r.newJobs30d]));
    }
    filename = "job-intel-region.csv";
  } else if (kind === "source") {
    const sources = await getSourceBreakdown();
    lines.push(csvRow(["source", "open_jobs", "new_jobs_30d"]));
    for (const s of sources) {
      lines.push(csvRow([s.source, s.openJobs, s.newJobs30d]));
    }
    filename = "job-intel-source.csv";
  } else {
    // fallback
    lines.push(csvRow(["error"]));
    lines.push(csvRow([`Unknown kind: ${kind}`]));
  }

  const csv = lines.join("\r\n");

  return new Response(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}

