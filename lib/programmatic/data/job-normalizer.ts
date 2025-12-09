// lib/programmatic/data/job-normalizer.ts
// STEP 1–2: Normalized shape + normalizer + badge rules (data-only, no UI)

export type RawJob = any;

export type NormalizedJob = {
  title: string;
  company: string;
  url: string;
  location?: string | null;
  remote?: boolean | null;
  company_logo_url?: string | null;
  posted_at?: string | null;
  badges?: string[];
};

/**
 * Normalisasi 1 job mentah ke shape standar yang dipakai role pages.
 * Aman dipanggil dari mana saja: role-page builder, API, dsb.
 */
export function normalizeJob(raw: RawJob): NormalizedJob {
  if (!raw) {
    throw new Error("[job-normalizer] normalizeJob called with empty job");
  }

  const title =
    raw.title ||
    raw.job_title ||
    raw.position ||
    "Unknown role";

  const company =
    raw.company ||
    raw.company_name ||
    raw.employer_name ||
    raw.org_name ||
    "Unknown company";

  const url =
    raw.url ||
    raw.apply_url ||
    raw.application_url ||
    raw.job_url ||
    "#";

  const location =
    raw.location ||
    raw.city ||
    raw.country ||
    raw.region ||
    raw.geo ||
    null;

  const remote =
    typeof raw.remote === "boolean"
      ? raw.remote
      : raw.is_remote ?? raw.remote_only ?? null;

  const company_logo_url =
    raw.company_logo_url ||
    raw.company_logo ||
    raw.logo_url ||
    raw.logo ||
    raw.company?.logo_url ||
    raw.company?.logo ||
    raw.companies?.logo_url ||
    raw.companies?.logo ||
    null;

  const posted_at = pickTimestamp(raw);

  const badges = computeBadges(raw, posted_at);

  return {
    title,
    company,
    url,
    location,
    remote,
    company_logo_url,
    posted_at,
    badges,
  };
}

/**
 * Ambil timestamp mentah dari berbagai kemungkinan field nama.
 */
function pickTimestamp(raw: RawJob): string | null {
  const ts =
    raw.posted_at ||
    raw.postedAt ||
    raw.published_at ||
    raw.publishedAt ||
    raw.created_at ||
    raw.createdAt ||
    raw.detected_at ||
    raw.detectedAt ||
    raw.updated_at ||
    raw.updatedAt;

  if (!ts) return null;
  const date = new Date(ts);
  if (isNaN(date.getTime())) return null;
  return date.toISOString();
}

/**
 * Hitung badges dasar (max 3) untuk job.
 * Rules simple, bisa di-extend nanti:
 * - Remote-first culture
 * - Actively hiring (job baru <= 7 hari)
 * - Popular company
 * - Hiring rapidly
 * - Trusted employer · score
 */
export function computeBadges(raw: RawJob, postedISO: string | null): string[] {
  const badges: string[] = [];

  // 1) Kalau backend sudah kirim badges array, pakai langsung.
  if (Array.isArray(raw.badges) && raw.badges.length > 0) {
    return raw.badges.slice(0, 3);
  }

  // 2) Flag boolean yang mungkin ada
  if (raw.remote_first || raw.remoteFirst || raw.remote_first_culture) {
    badges.push("Remote-first culture");
  }

  if (raw.actively_hiring || raw.activelyHiring || raw.is_actively_hiring) {
    badges.push("Actively hiring");
  }

  if (raw.popular_company || raw.popularCompany || raw.is_popular_company) {
    badges.push("Popular company");
  }

  if (raw.hiring_rapidly || raw.hiringRapidly || raw.is_hiring_rapidly) {
    badges.push("Hiring rapidly");
  }

  const trustScore =
    raw.trusted_employer_score ??
    raw.trustScore ??
    raw.trust_score ??
    raw.company?.trust_score;

  if (typeof trustScore === "number") {
    badges.push(`Trusted employer · ${trustScore}`);
  }

  // 3) Fallback heuristik: kalau belum ada badge sama sekali,
  // dan job baru (<= 7 hari), anggap "Actively hiring".
  if (badges.length === 0 && postedISO) {
    const postedDate = new Date(postedISO);
    if (!isNaN(postedDate.getTime())) {
      const diffDays = getDiffDays(postedDate);
      if (diffDays !== null && diffDays <= 7) {
        badges.push("Actively hiring");
      }
    }
  }

  return badges.slice(0, 3);
}

function getDiffDays(date: Date): number | null {
  if (!date) return null;
  const diffMs = Date.now() - date.getTime();
  return Math.floor(diffMs / (1000 * 60 * 60 * 24));
}
