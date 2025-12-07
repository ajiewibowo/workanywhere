// scripts/qa/qa-reasoner.ts

import { runReasoner } from "../../lib/programmatic/agent/reasoner/reasoner-v1.ts";
import { rewriteForReadabilityMarkdown } from "../../lib/ai/readabilityRewrite.ts";
import { evaluateRewrite } from "../../lib/programmatic/agent/evaluator/evaluator-md.ts";
import { runQualityPolicy } from "../../lib/programmatic/agent/policy/quality-policy.ts";
import { runRewriteSafety } from "../../lib/programmatic/agent/safety/rewrite_guard.ts";
import { getRolePageSample } from "../../lib/programmatic/data/sample-role.ts";

async function main() {
  console.log("=== QA REASONER v1 ===");

  const sample = await getRolePageSample();
  if (!sample) {
    console.error("No sample found.");
    return;
  }

  console.log("Slug:", sample.slug);

  const draftRes = await rewriteForReadabilityMarkdown({
    markdown: sample.content,
    targetFlesch: 60,
    minWords: 400,
  });

  if (!draftRes.ok || !draftRes.markdown) {
    console.error("Failed to rewrite:", draftRes.reason);
    return;
  }

  const evalRes = await evaluateRewrite(sample.content, draftRes.markdown);
  const policyRes = runQualityPolicy(evalRes, [
    `EvalOverall=${evalRes.overall_score}`,
    ...(evalRes.reasons ?? []),
  ]);
  const safetyRes = runRewriteSafety(sample.content, draftRes.markdown);

  const mergedReasons = [
    ...(evalRes.reasons ?? []),
    ...(policyRes.policyReasons ?? []),
    ...(safetyRes.reasons ?? []),
  ];

  const reasonerOut = runReasoner({
    draft: draftRes.markdown,
    evaluation: evalRes,
    policy: policyRes,
    safety: safetyRes,
    reasons: mergedReasons,
  });

  console.log("\n--- DECISION ---");
  console.log("Decision:", reasonerOut.decision);
  console.log("Reasons:", reasonerOut.decisionReasons);

  console.log("\n--- SUPPORTING SIGNALS ---");
  console.log("Evaluator Score:", evalRes?.overall_score);
  console.log("Policy PASS:", policyRes?.pass);
  console.log("Safety:", safetyRes?.ok ? "OK" : "FAIL");
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });

