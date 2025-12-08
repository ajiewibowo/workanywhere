// lib/programmatic/data/loadSeoBlocks.ts
// MODE: server-only

import { normalizeSlot } from "./slot-normalizer";
import { loadRoleSlotsFromDB } from "../slots/persistence";

export async function loadSeoBlocks(slug: string) {
  try {
    // Ambil raw slot JSON dari DB atau file
    const rawSlot = await loadRoleSlotsFromDB(slug);

    // Normalisasi - memastikan semua field ada
    const slot = normalizeSlot(rawSlot || {});

    // Return shape final – HARUS konsisten dengan Hybrid SEO Blocks
    return {
      overview: slot.overview,
      keySkills: slot.keySkills,
      responsibilities: slot.responsibilities,
      faq: slot.faq,
      pathways: slot.pathways,
      signals: slot.signals,
      marketInsights: slot.marketInsights,
      insightsLongform: slot.insightsLongform,
    };
  } catch (err) {
    console.warn("[loadSeoBlocks] Slot load error:", err);

    // fallback absolut: schema lengkap + kosong
    return {
      overview: "",
      keySkills: [],
      responsibilities: [],
      faq: [],
      pathways: [],
      signals: { trend: null, demandLevel: null },
      marketInsights: "",
      insightsLongform: "",
    };
  }
}
