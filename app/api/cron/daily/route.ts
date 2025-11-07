import { exec } from "child_process";
import { NextResponse } from "next/server";

function runCommand(cmd: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const childProcess = exec(cmd, { cwd: process.cwd() });
    childProcess.stdout?.on("data", (d) => console.log(d));
    childProcess.stderr?.on("data", (d) => console.error(d));
    childProcess.on("exit", (code) =>
      code === 0 ? resolve() : reject(new Error(`${cmd} exited with code ${code}`))
    );
  });
}

export async function GET() {
  const commands = [
    "npm run scrape:remotive",
    "npm run scrape:remoteok",
    "npm run sync:company-job-count",
    "npm run enrich:jobs",
    "npm run enrich:companies",
  ];

  const results: Array<{ command: string; success: boolean; error?: string }> = [];

  for (const cmd of commands) {
    console.log(`[DAILY CRON] Starting: ${cmd}`);
    try {
      await runCommand(cmd);
      console.log(`[DAILY CRON] Completed: ${cmd}`);
      results.push({ command: cmd, success: true });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      console.error(`[DAILY CRON] Failed: ${cmd} - ${errorMessage}`);
      results.push({ command: cmd, success: false, error: errorMessage });
    }
  }

  const allSuccess = results.every((r) => r.success);
  const status = allSuccess ? 200 : 207; // 207 Multi-Status if some failed

  return NextResponse.json(
    {
      ok: true,
      message: "Daily cron finished",
      results,
    },
    { status }
  );
}

