// lib/logos/generateAndPersistFallbackLogo.ts
// Helper to generate and persist fallback SVG logo for a company

import type { SupabaseClient } from "@supabase/supabase-js";
import { buildFallbackDataUrl } from "./fallbackSvg";
import { isManualLogo } from "@/lib/media/logo";

export interface GenerateFallbackLogoResult {
  ok: boolean;
  logoUrl?: string;
  error?: string;
}

/**
 * Generate and persist a fallback SVG logo for a company
 * - Generates SVG with 2-letter initials based on company name
 * - Stores as data URL in logo_url
 * - Sets logo_status = 'ok', logo_source = 'generated', logo_checked_at = now()
 * - NEVER overwrites manual logos (Supabase Storage or any non-fallback URL)
 */
export async function generateAndPersistFallbackLogo(opts: {
  supabase: SupabaseClient;
  companyId: string;
  companyName: string;
  existingLogoUrl?: string | null;
}): Promise<GenerateFallbackLogoResult> {
  const { supabase, companyId, companyName, existingLogoUrl } = opts;

  try {
    // CRITICAL: Never overwrite manual logos (Supabase Storage or any non-fallback URL)
    if (existingLogoUrl && isManualLogo(existingLogoUrl)) {
      return {
        ok: false,
        error: 'skip(manual-logo): company has manual logo (protected)',
      };
    }

    // Generate fallback SVG data URL
    const dataUrl = buildFallbackDataUrl(companyName);

    // Update company record
    const checkedAt = new Date().toISOString();
    const { error: updateError } = await supabase
      .from('companies')
      .update({
        logo_url: dataUrl,
        logo_source: 'generated',
        logo_status: 'ok',
        logo_checked_at: checkedAt,
        updated_at: checkedAt,
      })
      .eq('id', companyId);

    if (updateError) {
      return {
        ok: false,
        error: updateError.message,
      };
    }

    return {
      ok: true,
      logoUrl: dataUrl,
    };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

