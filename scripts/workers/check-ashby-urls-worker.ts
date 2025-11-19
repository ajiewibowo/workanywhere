import { createClient } from '@supabase/supabase-js'
import dotenv from 'dotenv'

dotenv.config({ path: '.env.local' })

// -------------------------------
// ENV
// -------------------------------
const supabaseUrl = process.env.SUPABASE_URL!
const supabaseServiceRole = process.env.SUPABASE_SERVICE_ROLE_KEY!
const discordWebhook = process.env.DISCORD_WEBHOOK_URL_WORKER!

if (!supabaseUrl || !supabaseServiceRole) {
  console.error('❌ Missing Supabase environment variables')
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseServiceRole)

function log(msg: string) {
  console.log(msg)
}

async function discord(message: string) {
  if (!discordWebhook) return
  try {
    await fetch(discordWebhook, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: message }),
    })
  } catch (e) {
    console.error('❌ Discord error:', e)
  }
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

// Validate Ashby job URL
async function checkAshbyUrl(url: string): Promise<number | null> {
  try {
    const res = await fetch(url, { redirect: 'manual' })
    return res.status
  } catch (err) {
    console.error(`⚠️ Fetch failed for ${url}`, err)
    return null
  }
}

// -------------------------------
// MAIN WORKER
// -------------------------------
async function main() {
  const startedAt = Date.now()
  await discord('🔎 **Ashby URL Checker** — START')

  // Fetch 300 random open Ashby jobs with company ats_key
  const { data: jobs, error } = await supabase
    .from('jobs')
    .select(`
      id,
      slug,
      title,
      source,
      source_job_id,
      is_closed,
      closed_at,
      ats_key,
      company_slug,
      companies!inner(ats_key)
    `)
    .eq('source', 'ashby')
    .eq('is_ats', true)
    .eq('is_closed', false)
    .order('created_at', { ascending: false })
    .limit(300)

  if (error) {
    await discord(`❌ Error fetching jobs: ${error.message}`)
    throw error
  }

  let checked = 0
  let valid = 0
  let closed = 0
  let failed = 0

  for (const job of jobs!) {
    checked++

    // Build Ashby URL using ats_key with fallback to company_slug
    // Priority: job.ats_key > company.ats_key > company_slug
    const company = Array.isArray(job.companies) ? job.companies[0] : job.companies
    const atsKey = job.ats_key || company?.ats_key || job.company_slug
    
    if (!atsKey || !job.source_job_id) {
      failed++
      continue
    }

    const url = `https://jobs.ashbyhq.com/${atsKey}/${job.source_job_id}`

    const status = await checkAshbyUrl(url)
    if (status === 200) {
      valid++
    } else if (status === 404 || status === 410 || status === 301 || status === 302) {
      // Mark job as closed
      const { error: updateErr } = await supabase
        .from('jobs')
        .update({
          is_closed: true,
          closed_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq('id', job.id)

      if (updateErr) {
        failed++
      } else {
        closed++
      }
    } else {
      failed++
    }

    await sleep(120) // rate-limit safety
  }

  const duration = ((Date.now() - startedAt) / 1000).toFixed(1)

  await discord(
    `✅ **Ashby URL Checker — DONE**\n` +
    `• Checked: ${checked}\n` +
    `• Valid: ${valid}\n` +
    `• Closed: ${closed}\n` +
    `• Failed: ${failed}\n` +
    `⏱ Duration: ${duration}s`
  )

  log(`Done in ${duration}s`)
}

main().catch(async (err) => {
  console.error(err)
  await discord(`❌ **Ashby URL Checker FAILED**\n\`${err}\``)
  process.exit(1)
})
