#!/usr/bin/env ts-node

/**
 * Script ini:
 * 1. Upsert kandidat Greenhouse companies ke ats_companies
 * 2. Ping boards.greenhouse.io/<slug> untuk cek board-nya hidup apa nggak
 * 3. Update health_status + is_active di ats_companies
 *
 * Jalankan dengan:
 *   SUPABASE_URL=... SUPABASE_SERVICE_KEY=... npx ts-node scripts/bootstrap-greenhouse-ats.ts
 */

import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

import fetch from "node-fetch";
import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY;

if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
  console.error("Missing SUPABASE_URL or SUPABASE_SERVICE_KEY env");
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

type Candidate = {
  name: string;
  domain: string;
  slugHints?: string[]; // kalau slug greenhouse beda dari domain/name
};

// =====================
// BATCH 1
// =====================
const BATCH1: Candidate[] = [
  { name: "Stripe", domain: "stripe.com" },
  { name: "Remote", domain: "remote.com", slugHints: ["remotecom"] },
  { name: "Wayfair", domain: "wayfair.com" },
  { name: "Pinterest", domain: "pinterest.com" },
  { name: "DocuSign", domain: "docusign.com" },
  { name: "Cloudflare", domain: "cloudflare.com" },
  { name: "Tripadvisor", domain: "tripadvisor.com", slugHints: ["tripadvisor"] },
  { name: "Upwork", domain: "upwork.com" },
  { name: "Notion", domain: "notion.so", slugHints: ["notion"] },
  { name: "Gusto", domain: "gusto.com" },
  { name: "Wise", domain: "wise.com" },
  { name: "Brex", domain: "brex.com" },
  { name: "Culture Amp", domain: "cultureamp.com", slugHints: ["cultureamp"] },
  { name: "Lattice", domain: "lattice.com" },
  { name: "Calendly", domain: "calendly.com" },
  { name: "Checkr", domain: "checkr.com" },
  { name: "Navan", domain: "navan.com", slugHints: ["tripactions", "navan"] },
  {
    name: "PlayStation",
    domain: "playstation.com",
    slugHints: ["sonyinteractiveentertainmentplaystation"],
  },
  { name: "Miro", domain: "miro.com" },
  { name: "Webflow", domain: "webflow.com" },
  { name: "Figma", domain: "figma.com" },
  { name: "Airtable", domain: "airtable.com" },
  { name: "Squarespace", domain: "squarespace.com" },
  { name: "Make", domain: "make.com", slugHints: ["integromat"] },
  { name: "Postman", domain: "postman.com" },
  { name: "Sourcegraph", domain: "sourcegraph.com" },
  { name: "Paddle", domain: "paddle.com" },
  { name: "Contentful", domain: "contentful.com" },
  { name: "Fivetran", domain: "fivetran.com" },
];

// =====================
// BATCH 2
// =====================
const BATCH2: Candidate[] = [
  { name: "Datadog", domain: "datadoghq.com" },
  { name: "Snowflake", domain: "snowflake.com" },
  { name: "MongoDB", domain: "mongodb.com" },
  { name: "Twilio", domain: "twilio.com" },
  { name: "CloudBees", domain: "cloudbees.com" },
  { name: "Invoca", domain: "invoca.com" },
  { name: "Attentive", domain: "attentive.com" },
  { name: "Benchling", domain: "benchling.com" },
  { name: "Gong", domain: "gong.io" },
  { name: "Amplitude", domain: "amplitude.com" },
  { name: "ZoomInfo", domain: "zoominfo.com" },
  { name: "Snyk", domain: "snyk.io" },
  { name: "Auth0", domain: "auth0.com" },
  { name: "Okta", domain: "okta.com" },
  { name: "Unity", domain: "unity.com", slugHints: ["unitytechnologies"] },
  { name: "Zapier", domain: "zapier.com" },

  { name: "Ironclad", domain: "ironcladapp.com" },
  { name: "Bench", domain: "bench.co" },
  { name: "Stream", domain: "getstream.io", slugHints: ["stream"] },
  { name: "Hinge Health", domain: "hingehealth.com" },
  { name: "LaunchDarkly", domain: "launchdarkly.com" },
  { name: "Lucid", domain: "lucid.co", slugHints: ["lucidsoftware"] },
  { name: "Iterable", domain: "iterable.com" },
  { name: "Algolia", domain: "algolia.com" },
  { name: "Klaviyo", domain: "klaviyo.com" },
  { name: "Sendbird", domain: "sendbird.com" },
  { name: "Mural", domain: "mural.co" },
  { name: "Loom", domain: "loom.com" },
  { name: "Airtame", domain: "airtame.com" },
  { name: "Ada", domain: "ada.support" },
  { name: "Grammarly", domain: "grammarly.com" },
  { name: "ShipBob", domain: "shipbob.com" },
  { name: "Teleport", domain: "goteleport.com", slugHints: ["teleport"] },
  { name: "Veriff", domain: "veriff.com" },

  { name: "HashiCorp", domain: "hashicorp.com" },
  { name: "Temporal", domain: "temporal.io" },
  { name: "Postscript", domain: "postscript.io" },
  { name: "Retool", domain: "retool.com" },
  { name: "Netlify", domain: "netlify.com" },
  { name: "Fastly", domain: "fastly.com" },
  { name: "BigCommerce", domain: "bigcommerce.com" },
  { name: "Daily", domain: "daily.co" },

  { name: "Etsy", domain: "etsy.com" },
  { name: "Duolingo", domain: "duolingo.com" },
  { name: "Thumbtack", domain: "thumbtack.com" },
  { name: "Vimeo", domain: "vimeo.com" },
  { name: "Peloton", domain: "onepeloton.com", slugHints: ["pelotoninteractive"] },
  { name: "Procore", domain: "procore.com" },
  { name: "Roku", domain: "roku.com" },
  { name: "Evernote", domain: "evernote.com" },
  { name: "Coinbase", domain: "coinbase.com" },
  { name: "Robinhood", domain: "robinhood.com" },
];

// =====================
// BATCH 3 – Remote-friendly focus
// =====================
const BATCH3: Candidate[] = [
  { name: "CircleCI", domain: "circleci.com" },
  { name: "Elastic", domain: "elastic.co", slugHints: ["elastic"] },
  { name: "1Password", domain: "1password.com", slugHints: ["1password"] },
  { name: "Protocol Labs", domain: "protocol.ai", slugHints: ["protocol"] },
  { name: "DuckDuckGo", domain: "duckduckgo.com", slugHints: ["duckduckgo"] },
  { name: "Quora", domain: "quora.com", slugHints: ["quora"] },
  { name: "Automattic", domain: "automattic.com", slugHints: ["automattic"] },
  { name: "Canonical", domain: "canonical.com", slugHints: ["canonical"] },
  { name: "Chainlink Labs", domain: "chain.link", slugHints: ["smartcontract"] },
  { name: "Aiven", domain: "aiven.io", slugHints: ["aiven"] },
  {
    name: "Clipboard Health",
    domain: "clipboardhealth.com",
    slugHints: ["clipboardhealth"],
  },
  { name: "Bitly", domain: "bitly.com", slugHints: ["bitly"] },
  { name: "Buffer", domain: "buffer.com", slugHints: ["buffer"] },
  { name: "Toggl", domain: "toggl.com", slugHints: ["toggl"] },
  { name: "Close", domain: "close.com", slugHints: ["close"] },
  { name: "GitLab", domain: "gitlab.com", slugHints: ["gitlab"] },
  { name: "Dropbox", domain: "dropbox.com", slugHints: ["dropbox"] },
  { name: "Atlassian", domain: "atlassian.com", slugHints: ["atlassian"] },
  { name: "Hopper", domain: "hopper.com", slugHints: ["hopper"] },
];

// =====================
// MERGE!
// =====================
const GREENHOUSE_CANDIDATES: Candidate[] = [...BATCH1, ...BATCH2, ...BATCH3];

function rootFromDomain(domain: string): string {
  return domain.replace(/^https?:\/\//, "").replace(/^www\./, "").split(".")[0];
}

function makeSlugCandidates(c: Candidate): string[] {
  const slugs: string[] = [];

  if (c.slugHints && c.slugHints.length > 0) {
    slugs.push(...c.slugHints);
  }

  if (c.domain) {
    slugs.push(rootFromDomain(c.domain)); // stripe.com → stripe
  }

  const cleaned = c.name.toLowerCase().replace(/[^a-z0-9]/g, "");
  const dashed = c.name
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-]/g, "");

  slugs.push(cleaned);
  slugs.push(dashed);

  // unik
  return Array.from(new Set(slugs));
}

async function httpStatus(url: string): Promise<number> {
  try {
    const res = await fetch(url, {
      redirect: "follow",
      headers: {
        "User-Agent": "WorkAnywhereGreenhouseChecker/1.0",
      },
    });
    return res.status;
  } catch (e) {
    console.error("Fetch error for", url, e);
    return -1;
  }
}

async function findGreenhouseBoardSlug(
  c: Candidate,
): Promise<{ slug: string | null; url: string | null; status: number }> {
  const slugCandidates = makeSlugCandidates(c);

  for (const slug of slugCandidates) {
    const url = `https://boards.greenhouse.io/${slug}`;
    const status = await httpStatus(url);
    console.log(`  [PING] ${c.name} → ${url} → ${status}`);

    if (status >= 200 && status < 300) {
      return { slug, url, status };
    }
  }

  return { slug: null, url: null, status: 0 };
}

async function upsertAtsCompany(c: Candidate) {
  // cari existing row greenhouse berdasarkan domain / name
  const { data: existing, error } = await supabase
    .from("ats_companies")
    .select("*")
    .eq("ats_type", "greenhouse")
    .or([`company_domain.eq.${c.domain}`, `company_name.ilike.${c.name}`].join(","))
    .limit(1)
    .maybeSingle();

  if (error) {
    console.error("Supabase select error", error);
  }

  if (existing) {
    // update domain kalau sebelumnya null
    const patch: any = {};
    if (!existing.company_domain && c.domain) {
      patch.company_domain = c.domain;
    }
    if (Object.keys(patch).length > 0) {
      const { error: updErr } = await supabase
        .from("ats_companies")
        .update(patch)
        .eq("id", existing.id);
      if (updErr) {
        console.error("Failed to patch existing ats_company", c.name, updErr);
      }
    }
    return existing;
  }

  // insert baru
  const { data: inserted, error: insErr } = await supabase
    .from("ats_companies")
    .insert({
      company_name: c.name,
      company_domain: c.domain,
      ats_type: "greenhouse",
      is_active: false, // mulai dari false → nanti diaktifkan kalau board OK
      health_status: "pending", // marker awal
    })
    .select("*")
    .single();

  if (insErr) {
    console.error("Insert ats_company failed for", c.name, insErr);
    throw insErr;
  }

  return inserted;
}

async function markCompanyHealth(rowId: string, ok: boolean) {
  const payload: any = {
    health_status: ok ? "ok" : "error",
  };
  if (ok) {
    payload.is_active = true;
  }

  const { error } = await supabase.from("ats_companies").update(payload).eq("id", rowId);

  if (error) {
    console.error("Failed to update health for", rowId, error);
  }
}

async function main() {
  console.log(`🚀 Bootstrapping Greenhouse ATS companies...`);
  console.log(`Total candidates: ${GREENHOUSE_CANDIDATES.length}`);

  for (const c of GREENHOUSE_CANDIDATES) {
    console.log(`\n🔹 Processing: ${c.name} (${c.domain})`);

    const row = await upsertAtsCompany(c);

    const board = await findGreenhouseBoardSlug(c);

    if (board.slug && board.url) {
      console.log(`✅ Board FOUND for ${c.name}: ${board.url}`);
      await markCompanyHealth(row.id, true);

      // NOTE: kalau lo punya kolom khusus, misal greenhouse_slug, bisa aktifkan ini:
      // await supabase.from("ats_companies").update({ greenhouse_slug: board.slug }).eq("id", row.id);
    } else {
      console.log(`❌ Board NOT FOUND for ${c.name}`);
      await markCompanyHealth(row.id, false);
    }
  }

  console.log("\n🎉 Done bootstrapping Greenhouse candidates.");
}

main().catch((err) => {
  console.error("Fatal error in bootstrap script", err);
  process.exit(1);
});
