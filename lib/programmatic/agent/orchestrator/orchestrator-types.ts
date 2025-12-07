export type RewriteInput = {
  slug: string;
  sourceContent: string;
  metadata?: Record<string, any>;
};

export type StageLog = {
  stage: string;
  ok: boolean;
  durationMs: number;
  costUsd?: number;
  reasons: string[];
  diagnostics?: any;
};

export type RewriteOutput = {
  ok: boolean;
  draft?: string;
  evaluation?: any;
  policy?: any;
  safety?: any;
  reasons?: string[];
  decision?: "AUTO_PUBLISH" | "NEEDS_REWRITE" | "EDITORIAL_REVIEW" | "BLOCKED";
  decisionReasons?: string[];
  meta?: {
    durationMs: number;
    costUsd: number;
    logs: StageLog[];
  };
  error?: any;
  stage?: string;
};

