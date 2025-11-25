// lib/discord/cronLog.ts
// Helper untuk mengirim Discord logs dari ingestion jobs (scrape scripts)
// Juga menyimpan log ke Supabase table `cron_logs` untuk tracking dan analytics

import { createClient } from "@supabase/supabase-js";

export type CronStatus = "success" | "warning" | "error";

/**
 * Recommended Supabase schema for cron_logs table:
 * 
 * CREATE TABLE cron_logs (
 *   id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 *   cron_name TEXT NOT NULL,
 *   status TEXT NOT NULL CHECK (status IN ('success', 'warning', 'error')),
 *   payload JSONB NOT NULL,
 *   duration_ms INTEGER,
 *   created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
 * );
 * 
 * CREATE INDEX idx_cron_logs_cron_name ON cron_logs(cron_name);
 * CREATE INDEX idx_cron_logs_created_at ON cron_logs(created_at DESC);
 * CREATE INDEX idx_cron_logs_status ON cron_logs(status);
 */

/**
 * Helper function untuk menyimpan log ke Supabase cron_logs table
 * Fails gracefully jika Supabase tidak tersedia atau terjadi error
 */
async function saveCronLogToSupabase(payload: {
  job: string;
  status: CronStatus;
  stats?: Record<string, any>;
  note?: string;
}): Promise<void> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceKey) {
    // Silently skip jika env vars tidak tersedia (tidak semua environment punya Supabase)
    return;
  }

  try {
    const supabase = createClient(supabaseUrl, serviceKey, {
      auth: { persistSession: false },
    });

    // Extract durationMs from stats if available (support berbagai format)
    let durationMs: number | null = null;
    if (payload.stats) {
      if (typeof payload.stats.durationMs === "number") {
        durationMs = payload.stats.durationMs;
      } else if (typeof payload.stats.duration === "string") {
        // Parse "1.5s" format
        const match = payload.stats.duration.match(/(\d+\.?\d*)s?/);
        if (match) {
          durationMs = Math.round(parseFloat(match[1]) * 1000);
        }
      } else if (typeof payload.stats.duration === "number") {
        durationMs = payload.stats.duration;
      }
    }

    // Build payload JSON untuk disimpan
    const logPayload = {
      job: payload.job,
      status: payload.status,
      stats: payload.stats || null,
      note: payload.note || null,
    };

    const { error } = await supabase.from("cron_logs").insert({
      cron_name: payload.job,
      status: payload.status,
      payload: logPayload,
      duration_ms: durationMs,
      created_at: new Date().toISOString(),
    });

    if (error) {
      // Log error tapi jangan throw - fail gracefully
      console.error("[cron-log] Failed to save log to Supabase:", error.message);
    }
  } catch (err) {
    // Fail gracefully jika terjadi error (misalnya table belum ada)
    console.error("[cron-log] Error saving to Supabase:", err);
    // Don't throw - supabase logging is optional
  }
}

export async function sendCronDiscordLog(payload: {
  job: string;
  status: CronStatus;
  stats?: Record<string, any>;
  note?: string;
}) {
  const webhookUrl =
    process.env.DISCORD_CRON_WEBHOOK_URL || process.env.DISCORD_WEBHOOK_URL;

  if (!webhookUrl) {
    console.warn(
      "[discord] DISCORD_CRON_WEBHOOK_URL or DISCORD_WEBHOOK_URL not set. Skipping Discord log."
    );
    // Tetap coba save ke Supabase meskipun Discord tidak tersedia
    await saveCronLogToSupabase(payload);
    return;
  }

  const emojiMap: Record<CronStatus, string> = {
    success: "✅",
    warning: "⚠️",
    error: "❌",
  };

  const emoji = emojiMap[payload.status];
  const lines = [`${emoji} **${payload.job}**`];

  if (payload.stats && Object.keys(payload.stats).length > 0) {
    const statsLines = Object.entries(payload.stats)
      .filter(([_, value]) => value !== undefined && value !== null)
      .map(([key, value]) => `  • ${key}: ${value}`);

    if (statsLines.length > 0) {
      lines.push("");
      lines.push(...statsLines);
    }
  }

  if (payload.note) {
    lines.push("");
    lines.push(`_${payload.note}_`);
  }

  const body = {
    content: lines.join("\n"),
  };

  // Kirim ke Discord dan Supabase secara parallel (tidak blocking)
  const promises = [
    (async () => {
      try {
        await fetch(webhookUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
      } catch (err) {
        console.error("[discord] Failed to send Discord log", err);
        // Don't throw - fail gracefully
      }
    })(),
    saveCronLogToSupabase(payload),
  ];

  // Wait for both, but don't fail if either fails
  await Promise.allSettled(promises);
}

