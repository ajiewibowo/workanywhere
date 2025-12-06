import type { RewriteSafetyResult } from "./rewrite_guard";

export function shouldAcceptRewrite(safety: RewriteSafetyResult): boolean {
  if (!safety.ok) return false;
  return true;
}
