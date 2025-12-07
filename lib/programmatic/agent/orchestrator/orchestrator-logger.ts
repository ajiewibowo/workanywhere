import { StageLog } from "./orchestrator-types";

export function createStageLogger() {
  const logs: StageLog[] = [];

  function sanitizeReasons(r?: any[]): string[] {
    if (!r) return [];
    return r
      .flat()
      .filter(Boolean)
      .map((x) => String(x));
  }

  function logStage(params: {
    stage: string;
    ok: boolean;
    durationMs: number;
    costUsd?: number;
    reasons?: any[];
    diagnostics?: any;
  }) {
    logs.push({
      stage: params.stage,
      ok: params.ok,
      durationMs: params.durationMs,
      costUsd: params.costUsd ?? 0,
      reasons: sanitizeReasons(params.reasons),
      diagnostics: params.diagnostics,
    });
  }

  function getLogs(): StageLog[] {
    return logs;
  }

  return { logStage, getLogs };
}

