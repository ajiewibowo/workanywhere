import { NextResponse } from "next/server";
import { getGlobalJobStats, getJobsTimeSeries, getRoleMix, getTopSkills } from "@/lib/intel/jobs";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const [global, timeseries, roleMix, skills] = await Promise.all([
      getGlobalJobStats(),
      getJobsTimeSeries(7),
      getRoleMix(),
      getTopSkills(10),
    ]);

    return NextResponse.json({
      global,
      timeseriesSample: timeseries.slice(0, 5),
      timeseriesTotal: timeseries.length,
      roleMix,
      skills,
    });
  } catch (error: any) {
    return NextResponse.json(
      {
        error: error?.message || "Unknown error",
        stack: error?.stack,
      },
      { status: 500 }
    );
  }
}

