import fetch from "node-fetch";
import { getAllRoles } from "@/lib/programmatic/data/roles.config";

const BASE_URL = "http://localhost:3000/sandbox/programmatic/roles";

// Generate roles dynamically from roles.config.ts
const roles = getAllRoles()
  .map((role) => `${role.slug}-remote`)
  .slice(0, 100);

async function runQA() {
  console.log("🧪 QA START\n");

  let pass = 0;
  let fail = 0;

  for (const slug of roles) {
    const url = `${BASE_URL}/${slug}`;

    try {
      const res = await fetch(url);
      const html = await res.text();

      const ok =
        res.status === 200 &&
        html.length > 5000 &&
        html.includes("Salary Snapshot") &&
        html.includes("Quick Facts");

      if (ok) {
        console.log(`✅ PASS  ${slug}`);
        pass++;
      } else {
        console.log(`❌ FAIL  ${slug} (status=${res.status})`);
        fail++;
      }
    } catch (err) {
      console.log(`🔥 ERROR ${slug}`);
      fail++;
    }
  }

  console.log("\n---");
  console.log(`✅ PASS: ${pass}`);
  console.log(`❌ FAIL: ${fail}`);
}

runQA();
