const BASE = "https://www.workanywhere.pro";

type Check = { url: string; expect: number };

async function check({ url, expect }: Check) {
  const res = await fetch(url, { redirect: "manual" });
  const ok = res.status === expect;
  console.log(`${ok ? "✅" : "❌"} ${url} → ${res.status}`);
  if (!ok) process.exitCode = 1;
}

(async () => {
  const roleSlugs = ["software-engineer", "data-analyst"];
  const skillSlugs = ["javascript", "developer"];
  const invalidSlugs = ["random-shit", "senior-software-engineer-remote"];

  for (const slug of roleSlugs) {
    await check({ url: `${BASE}/remote-jobs/${slug}`, expect: 200 });
    await check({ url: `${BASE}/remote-jobs/${slug}/page/2`, expect: 404 });
  }

  for (const slug of skillSlugs) {
    await check({ url: `${BASE}/remote-jobs/${slug}`, expect: 200 });
    await check({ url: `${BASE}/remote-jobs/${slug}/page/2`, expect: 200 });
  }

  for (const slug of invalidSlugs) {
    await check({ url: `${BASE}/remote-jobs/${slug}`, expect: 404 });
  }
})();
