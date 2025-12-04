// lib/tools/components/ToolCtaSection.tsx
import Link from 'next/link';
import type { ToolCtaContext, RecommendedJob } from '@/lib/programmatic/job-recommendations';

interface ToolCtaSectionProps {
  context: ToolCtaContext;
  jobs?: RecommendedJob[];
}

/**
 * Helper: bikin primary CTA copy berdasarkan tipe tool.
 */
function getPrimaryCopy(context: ToolCtaContext): { title: string; body: string; ctaLabel: string } {
  switch (context.type) {
    case 'job_title_normalizer':
      return {
        title: 'Find remote roles that match your normalized title',
        body: 'Gunakan hasil normalisasi job title untuk langsung mencari lowongan remote yang relevan dan ATS-friendly.',
        ctaLabel: 'Browse matching remote jobs',
      };

    case 'resume_keyword_extractor':
      return {
        title: 'Apply your skills to real remote jobs',
        body: 'Keyword yang baru kamu extract bisa langsung dipakai untuk mencari lowongan remote yang benar-benar butuh skill tersebut.',
        ctaLabel: 'Find jobs using these skills',
      };

    case 'remote_savings_calculator':
      return {
        title: 'Turn your savings into a better remote career',
        body: 'Kalau kerja remote sudah menghemat biaya dan waktu, langkah selanjutnya adalah mencari role yang gajinya juga naik.',
        ctaLabel: 'Explore high-paying remote jobs',
      };

    case 'time_zone_overlap':
      return {
        title: 'Find remote jobs that fit your time zone overlap',
        body: 'Cari role remote yang jam kerjanya cocok dengan kombinasi timezone yang kamu pilih.',
        ctaLabel: 'See time-zone-friendly roles',
      };

    default:
      return {
        title: 'Find your next remote role',
        body: 'Lanjutkan perjalanan kamu dengan menjelajahi lowongan remote yang cocok dengan profil dan preferensimu.',
        ctaLabel: 'Browse remote jobs',
      };
  }
}

/**
 * Helper: bikin href primary CTA (pakai /jobs?q=... supaya aman).
 */
function buildPrimaryHref(context: ToolCtaContext): string {
  switch (context.type) {
    case 'job_title_normalizer': {
      if (context.normalizedTitle) {
        // Ambil hanya 1 kata pertama dari normalized title,
        // biar query simple dan punya peluang besar ada hasil.
        const firstWord = context.normalizedTitle.split(/\s+/)[0];
        return `/jobs?q=${encodeURIComponent(firstWord)}`;
      }
      return '/jobs?q=remote%20jobs';
    }

    case 'resume_keyword_extractor': {
      const skills = context.skills ?? [];
      if (skills.length > 0) {
        // Pakai hanya skill pertama sebagai query utama (1 kata / 1 frasa pendek).
        const primary = skills[0];
        return `/jobs?q=${encodeURIComponent(primary)}`;
      }
      return '/jobs?q=remote%20jobs';
    }

    case 'remote_savings_calculator': {
      // IMPORTANT:
      // Untuk sekarang, JANGAN arahkan ke query yang riskan kosong.
      // Bawa user ke /jobs (selalu ada hasil).
      return '/jobs';
    }

    case 'time_zone_overlap': {
      // Sama: CTA utama ke /jobs supaya tidak pernah mendarat di search kosong.
      return '/jobs';
    }

    default:
      return '/jobs';
  }
}

export function ToolCtaSection({ context, jobs }: ToolCtaSectionProps) {
  const copy = getPrimaryCopy(context);
  const href = buildPrimaryHref(context);
  const hasJobs = Array.isArray(jobs) && jobs.length > 0;

  return (
    <section className="mt-10 rounded-xl border border-border/60 bg-muted/40 px-4 py-5 sm:px-6 sm:py-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="max-w-xl">
          <p className="text-xs font-semibold uppercase tracking-wide text-primary">
            Continue your remote journey
          </p>
          <h2 className="mt-1 text-lg font-semibold sm:text-xl">{copy.title}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{copy.body}</p>
        </div>

        <div className="mt-3 sm:mt-0">
          <Link
            href={href}
            className="inline-flex items-center justify-center rounded-full px-4 py-2 text-sm font-medium shadow-sm transition hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            {copy.ctaLabel}
          </Link>
        </div>
      </div>

      {hasJobs && (
        <div className="mt-4 border-t border-border/60 pt-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Recommended remote roles
          </p>
          <ul className="mt-2 space-y-1.5 text-sm">
            {jobs!.map((job) => (
              <li key={job.id} className="flex items-start gap-2">
                <span aria-hidden className="mt-[6px] inline-block h-1.5 w-1.5 rounded-full bg-primary" />
                <Link
                  href={job.url}
                  className="inline-flex flex-col leading-snug hover:underline"
                >
                  <span className="font-medium">{job.title}</span>
                  <span className="text-xs text-muted-foreground">
                    {job.company}
                    {job.location ? ` • ${job.location}` : null}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
