#!/usr/bin/env tsx
import 'dotenv/config';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

async function checkUrl(url: string) {
  try {
    const res = await fetch(url, { method: 'GET', redirect: 'follow' });
    return res.status;
  } catch {
    return 0;
  }
}

async function main() {
  console.log(`🔍 Checking Ashby URLs…`);

  // Ambil 200 job Ashby random
  // Check both source='ashby' and ats_provider='ashby' for compatibility
  const { data: jobs, error } = await supabase
    .from('jobs')
    .select(
      `id, title, source, source_job_id, ashby_id, ats_key, ats_provider, status, closed_at,
       company:companies(id, slug, ats_provider, ats_key)`
    )
    .or('source.eq.ashby,ats_provider.eq.ashby')
    .limit(200);

  if (error) {
    console.error(error);
    return;
  }

  if (!jobs || jobs.length === 0) {
    console.log('No Ashby jobs found');
    return;
  }

  let closed = 0;
  let ok = 0;

  for (const job of jobs) {
    // Get Ashby job ID (prefer ashby_id, fallback to source_job_id)
    const ashbyId = job.ashby_id || job.source_job_id;
    // Get Ashby slug (prefer job.ats_key, fallback to company.ats_key)
    // Note: company is typed as array by Supabase, but it's actually a single object or null
    const company = Array.isArray(job.company) ? job.company[0] : job.company;
    const ashbySlug = job.ats_key || company?.ats_key;
    
    if (!ashbySlug || !ashbyId) {
      console.log(`⚠️  Skipping ${job.title} - missing ats_key or ashby_id`);
      continue;
    }

    const url = `https://jobs.ashbyhq.com/${ashbySlug}/${ashbyId}`;
    const status = await checkUrl(url);

    if (status === 200) {
      ok++;
      continue;
    }

    closed++;

    console.log(
      `❌ [CLOSED] ${job.title} | URL=${url} | status=${status}`
    );

    await supabase
      .from('jobs')
      .update({ status: 'closed', closed_at: new Date().toISOString() })
      .eq('id', job.id);
  }

  console.log(`\n📊 Summary:`);
  console.log(`   ✔ Valid URLs  : ${ok}`);
  console.log(`   ❌ Closed URLs : ${closed}`);

  // Optional: Discord webhook
  if (process.env.DISCORD_WEBHOOK_URL) {
    await fetch(process.env.DISCORD_WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        content: `🔍 **Ashby URL Checker**\n✔ Valid: ${ok}\n❌ Closed: ${closed}`,
      }),
    });
  }

  console.log(`\n✅ Done.`);
}

main();

