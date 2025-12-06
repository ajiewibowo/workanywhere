// scripts/qa-rewrite-safety.ts
import { runRewriteSafety } from "../lib/programmatic/agent/safety/rewrite_guard";

function logCase(name: string, before: string, after: string) {
  const res = runRewriteSafety(before, after);
  console.log(name, { ok: res.ok, score: res.score, reasons: res.reasons });
}

function main() {
  // Case 1: Normal (harus PASS)
  logCase(
    "normal-small-change",
    "This is a remote job page with a link to /remote-jobs/software-engineer.",
    "This is a remote job page with a link to /remote-jobs/software-engineer, rewritten slightly for clarity."
  );

  // Case 2: Growth berlebihan (harus BLOCK via growth)
  const before = "Short content about remote work.";
  const after =
    before +
    " " +
    "Very long extra explanation about remote work and many other details that unnecessarily blow up the text size to test the safety system.".repeat(
      10
    );
  logCase("excessive-growth", before, after);

  // Case 3: Internal link hilang (harus BLOCK via internal link)
  logCase(
    "lost-internal-link",
    "Learn more at /remote-jobs/software-engineer for details.",
    "Learn more at our remote jobs page for details." // link string ilang
  );

  // Case 4: Repetition gila (harus naikin score via repetition)
  const repAfter = "remote work ".repeat(30);
  logCase("repetition", "remote work is good", repAfter);
}

main();
