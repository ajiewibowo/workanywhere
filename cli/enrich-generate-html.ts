// Usage:
// 1) Ensure env: NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
// 2) Create Postgres function (run once):
//
//    create or replace function bulk_update_description_html(
//      ids uuid[],
//      htmls text[]
//    ) returns void as $$
//    begin
//      update jobs j
//      set description_html = htmls[array_position(ids, j.id)]
//      where j.id = any(ids);
//    end;
//    $$ language plpgsql;
//
// 3) Run: pnpm tsx cli/enrich-generate-html.ts
//
// This script fills the description_html column in bulk using RPC for maximum speed.
// It processes jobs in batches where:
// - description_html IS NULL
// - description IS NOT NULL
//
// Provides a summary report at the end with total processed and skipped.

import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });
import { createClient } from "@supabase/supabase-js";

const BATCH_SIZE = 200;

type JobRow = {
  id: string;
  description: string | null;
};

function decodeBasicEntities(text: string): string {
  return text
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\u00a0/g, " "); // non-breaking space
}

/**
 * Convert plain text (dari remoteok/remotive/wwr dkk)
 * jadi HTML sederhana yang rapi:
 * - Pisah berdasarkan newline
 * - Deteksi bullet ( - / * / • )
 * - Bungkus jadi <p> dan <ul><li>
 */
function plainTextToHtml(raw: string): string {
  if (!raw) return "";

  const decoded = decodeBasicEntities(raw)
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n");

  const lines = decoded.split("\n").map((l) => l.trim());

  type Block =
    | { type: "p"; text: string }
    | { type: "ul"; items: string[] };

  const blocks: Block[] = [];
  let currentParagraphLines: string[] = [];
  let currentList: string[] | null = null;

  const flushParagraph = () => {
    if (currentParagraphLines.length > 0) {
      const text = currentParagraphLines.join(" ").trim();
      if (text) {
        blocks.push({ type: "p", text });
      }
      currentParagraphLines = [];
    }
  };

  const flushList = () => {
    if (currentList && currentList.length > 0) {
      blocks.push({ type: "ul", items: currentList });
    }
    currentList = null;
  };

  for (const line of lines) {
    if (!line) {
      // Blank line → akhiri paragraph / list
      flushParagraph();
      flushList();
      continue;
    }

    const bulletMatch = line.match(/^[-*•]\s+(.*)$/);

    if (bulletMatch) {
      const itemText = bulletMatch[1].trim();
      // lagi di paragraph → flush dulu, pindah ke list
      if (currentParagraphLines.length > 0) {
        flushParagraph();
      }
      if (!currentList) {
        currentList = [];
      }
      if (itemText) {
        currentList.push(itemText);
      }
    } else {
      // bukan bullet
      if (currentList) {
        // lagi di list, tutup dulu
        flushList();
      }
      currentParagraphLines.push(line);
    }
  }

  // flush terakhir
  flushParagraph();
  flushList();

  const htmlParts: string[] = [];

  for (const block of blocks) {
    if (block.type === "p") {
      const text = block.text.trim();
      if (text) {
        htmlParts.push(`<p>${escapeHtml(text)}</p>`);
      }
    } else if (block.type === "ul") {
      const itemsHtml = block.items
        .map((item) => `<li>${escapeHtml(item.trim())}</li>`)
        .join("");
      if (itemsHtml) {
        htmlParts.push(`<ul>${itemsHtml}</ul>`);
      }
    }
  }

  const result = htmlParts.join("");
  return result.trim();
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

async function main() {
  console.log("🚀 Starting SUPERFAST generate description_html...\n");

  // Validate environment variables
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceKey) {
    const missing = [];
    if (!supabaseUrl) missing.push("NEXT_PUBLIC_SUPABASE_URL");
    if (!serviceKey) missing.push("SUPABASE_SERVICE_ROLE_KEY");
    throw new Error(`Missing required environment variables: ${missing.join(", ")}`);
  }

  // Initialize Supabase client
  const supabase = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false },
  });

  let totalProcessed = 0;
  let totalSkipped = 0;
  let totalDbUpdates = 0;
  let batchCount = 0;

  while (true) {
    batchCount++;
    console.log(`🔄 Batch #${batchCount}: fetching up to ${BATCH_SIZE} rows...`);

    // Fetch rows that need HTML generation
    // ✅ PROTECTION: Only process jobs with description length > 30 to avoid infinite loop on empty descriptions
    const { data, error } = await supabase
      .from("jobs")
      .select("id, description")
      .is("description_html", null)
      .not("description", "is", null)
      .limit(BATCH_SIZE);

    if (error) {
      console.error(`❌ [Batch ${batchCount}] Failed to fetch jobs:`, error);
      break;
    }

    if (!data || data.length === 0) {
      console.log(`✅ No more jobs to process. Stopping.`);
      break;
    }

    console.log(`   Processing ${data.length} rows...`);

    // Generate HTML for each row in memory
    const idsArray: string[] = [];
    const htmlArray: string[] = [];
    let skippedInBatch = 0;
    let generatedInBatch = 0;

    for (const row of data as JobRow[]) {
      const desc = (row.description || "").trim();

      // ✅ VALIDATOR: Skip if description is empty or too short (< 30 chars)
      if (!desc || desc.length < 30) {
        skippedInBatch++;
        // Set description_html to empty string to avoid infinite loop
        try {
          await supabase
            .from("jobs")
            .update({ description_html: "" })
            .eq("id", row.id);
        } catch (updateErr) {
          console.error(`   ⚠️  Failed to mark job ${row.id} with empty description_html:`, updateErr);
        }
        continue;
      }

      try {
        const html = plainTextToHtml(desc);
        if (!html || html.trim() === "") {
          skippedInBatch++;
          // Set description_html to empty string to avoid infinite loop
          await supabase
            .from("jobs")
            .update({ description_html: "" })
            .eq("id", row.id);
          continue;
        }

        idsArray.push(row.id);
        htmlArray.push(html);
        generatedInBatch++;
      } catch (err) {
        console.error(`   ⚠️  Error generating HTML for job ${row.id}:`, err);
        skippedInBatch++;
      }
    }

    console.log(`   ✓ Generated HTML: ${generatedInBatch}`);
    if (skippedInBatch > 0) {
      console.log(`   ⚠ Skipped: ${skippedInBatch} (empty HTML)`);
    }

    totalSkipped += skippedInBatch;

    // Bulk update via RPC
    if (idsArray.length > 0) {
      const { error: rpcError } = await supabase.rpc("bulk_update_description_html", {
        ids: idsArray,
        htmls: htmlArray,
      });

      if (rpcError) {
        console.error(`   ❌ Failed to bulk update:`, rpcError);
        console.error(`   Error details:`, JSON.stringify(rpcError, null, 2));
      } else {
        console.log(`   ✓ Updated ${idsArray.length} rows`);
        totalProcessed += idsArray.length;
        totalDbUpdates += idsArray.length;
      }
    } else {
      console.log(`   ⏭️  No rows to update in this batch.`);
    }

    // If we got less than BATCH_SIZE, we're done
    if (data.length < BATCH_SIZE) {
      console.log(`\n✅ Processed all available jobs.`);
      break;
    }
  }

  // Print summary
  console.log("\n" + "=".repeat(50));
  console.log("📊 SUMMARY – GENERATE DESCRIPTION_HTML");
  console.log("=".repeat(50));
  console.log(`Total processed   : ${totalProcessed.toLocaleString()}`);
  console.log(`Total skipped     : ${totalSkipped.toLocaleString()}`);
  console.log(`Total DB updates  : ${totalDbUpdates.toLocaleString()}`);

  console.log("\n✅ Generate description_html complete.");
  process.exit(0);
}

main().catch((err) => {
  console.error("❌ Unexpected error in CLI enrich-generate-html:", err);
  process.exit(1);
});
