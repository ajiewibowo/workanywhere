🧭 ACTION PLAN – STEP 1 (Prototype Job List + Empty State – SANDBOX)

Mode: SAFE CODING — AJIE MAIN PRESET
Scope: HANYA sandbox, tanpa sentuh production / file sakral.

Langkah-langkah:

Buat helper sandbox get-role-jobs.ts

Lokasi: lib/sandbox/programmatic/jobs/get-role-jobs.ts

Define SandboxRoleJob

Implement getJobsForProgrammaticRoleSlug(slug)

Untuk sekarang, pakai MOCK_JOBS per slug + TODO untuk nanti integrasi ke lib/jobs.ts (read-only).

Buat komponen sandbox JobCard

Lokasi: lib/sandbox/programmatic/jobs/job-card.tsx

Server component sederhana

Tampilkan title, company, location, employment type, apply link.

Buat route sandbox viewer

Lokasi: app/sandbox/programmatic/roles/[slug]/jobs/page.tsx

Ambil params.slug

Panggil getJobsForProgrammaticRoleSlug(slug)

Render:

Kalau ada job → list JobCard

Kalau kosong → empty state No active remote {role} jobs right now...

Tambahkan helper kecil di dalam page

formatRoleNameFromSlug(slug) → cuma replace - → space + capitalize

Dipakai untuk heading & empty state message.

Manual test di browser

Contoh: /sandbox/programmatic/roles/react-developer/jobs

Cek path: ada list vs empty state sesuai MOCK_JOBS.

Semua ini belum menyentuh RoleTemplate & bisa dihapus/ubah kapan aja setelah helper beneran siap.

🧩 STEP 1 – FILE 1
lib/sandbox/programmatic/jobs/get-role-jobs.ts
// lib/sandbox/programmatic/jobs/get-role-jobs.ts
// Sandbox-only helper for fetching jobs by programmatic role slug.
// NOTE: This file sengaja pakai MOCK_JOBS dulu.
// Nanti kalau mau integrasi beneran ke lib/jobs.ts, tinggal ganti bagian MOCK_JOBS,
// TANPA mengubah signature fungsi publiknya.

export type SandboxRoleJob = {
  id: string;
  title: string;
  companyName: string;
  location?: string;
  employmentType?: string;
  applyUrl?: string;
  postedAtRelative?: string; // e.g. "2 days ago"
};

// Simple mock dataset untuk sandbox.
// Aman dipakai buat visual testing sampai integrasi ke data beneran.
const MOCK_JOBS: Record<string, SandboxRoleJob[]> = {
  "react-developer": [
    {
      id: "mock-react-1",
      title: "Senior React Developer",
      companyName: "Acme Remote Labs",
      location: "Remote (Worldwide)",
      employmentType: "Full-time",
      applyUrl: "#",
      postedAtRelative: "2 days ago",
    },
    {
      id: "mock-react-2",
      title: "React Engineer (TypeScript)",
      companyName: "Global SaaS Inc",
      location: "Remote (US/EU overlap)",
      employmentType: "Contract",
      applyUrl: "#",
      postedAtRelative: "5 days ago",
    },
  ],
  "backend-developer": [
    {
      id: "mock-backend-1",
      title: "Backend Developer (Node.js)",
      companyName: "Async Systems",
      location: "Remote (Europe)",
      employmentType: "Full-time",
      applyUrl: "#",
      postedAtRelative: "1 day ago",
    },
  ],
  // Contoh role lain bisa ditambah pelan-pelan sesuai kebutuhan testing.
  // Role yang tidak ada dalam MOCK_JOBS akan otomatis dianggap "no jobs".
};

// TODO (future):
// Integrasikan ke helper beneran dari lib/jobs.ts.
// Contoh pola yang diharapkan (PSEUDOCODE, JANGAN DIPAKAI LANGSUNG):
//
// import { getJobsByRoleSlug } from "@/lib/jobs";
//
// async function fetchRealJobs(slug: string): Promise<SandboxRoleJob[]> {
//   const rawJobs = await getJobsByRoleSlug(slug);
//   return rawJobs.map(mapToSandboxRoleJob);
// }

function mapToSandboxRoleJob(input: SandboxRoleJob): SandboxRoleJob {
  // Sekarang input-nya sudah SandboxRoleJob sendiri (dari MOCK),
  // tapi fungsi ini disiapkan supaya nanti mudah diubah dari raw job type.
  return {
    id: input.id,
    title: input.title,
    companyName: input.companyName,
    location: input.location,
    employmentType: input.employmentType,
    applyUrl: input.applyUrl,
    postedAtRelative: input.postedAtRelative,
  };
}

export async function getJobsForProgrammaticRoleSlug(
  slug: string
): Promise<SandboxRoleJob[]> {
  // STEP 1: Sandbox mode pakai mock data.
  const mockJobs = MOCK_JOBS[slug] ?? [];
  const mapped = mockJobs.map(mapToSandboxRoleJob);

  // Di masa depan, logic bisa diubah jadi:
  // const rawJobs = await fetchRealJobs(slug);
  // return rawJobs.map(mapToSandboxRoleJob);

  return mapped;
}

🧩 STEP 1 – FILE 2
lib/sandbox/programmatic/jobs/job-card.tsx
// lib/sandbox/programmatic/jobs/job-card.tsx
// Sandbox-only presentational component for job items.

import { SandboxRoleJob } from "./get-role-jobs";

type JobCardProps = {
  job: SandboxRoleJob;
};

export function JobCard({ job }: JobCardProps) {
  // Server component, no "use client" here.
  return (
    <article className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm mb-3">
      <header className="mb-2">
        <h3 className="text-base font-semibold text-gray-900">
          {job.title}
        </h3>
        <p className="text-sm text-gray-600">
          {job.companyName}
          {job.location ? ` • ${job.location}` : null}
        </p>
      </header>

      <div className="text-xs text-gray-500 mb-2">
        {job.employmentType ? <span>{job.employmentType}</span> : null}
        {job.postedAtRelative ? (
          <span className="ml-2">· {job.postedAtRelative}</span>
        ) : null}
      </div>

      <footer className="mt-2">
        {job.applyUrl ? (
          <a
            href={job.applyUrl}
            className="inline-flex items-center text-xs font-medium text-blue-600 hover:text-blue-800 underline"
          >
            View job &amp; apply
          </a>
        ) : (
          <span className="text-xs text-gray-400">
            No apply URL (sandbox mock)
          </span>
        )}
      </footer>
    </article>
  );
}

🧩 STEP 1 – FILE 3
app/sandbox/programmatic/roles/[slug]/jobs/page.tsx
// app/sandbox/programmatic/roles/[slug]/jobs/page.tsx
// Sandbox viewer untuk melihat job list per role slug.

import { getJobsForProgrammaticRoleSlug } from "@/lib/sandbox/programmatic/jobs/get-role-jobs";
import { JobCard } from "@/lib/sandbox/programmatic/jobs/job-card";

type RoleJobsPageProps = {
  params: {
    slug: string;
  };
};

function formatRoleNameFromSlug(slug: string): string {
  if (!slug) return "";
  const withSpaces = slug.replace(/-/g, " ");
  return withSpaces
    .split(" ")
    .filter(Boolean)
    .map((word) => word[0]?.toUpperCase() + word.slice(1))
    .join(" ");
}

export default async function RoleJobsPage({ params }: RoleJobsPageProps) {
  const slug = params.slug;
  const roleName = formatRoleNameFromSlug(slug);
  const jobs = await getJobsForProgrammaticRoleSlug(slug);
  const hasJobs = jobs.length > 0;

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col px-4 py-8">
      <header className="mb-6">
        <p className="text-xs uppercase tracking-wide text-gray-400">
          Sandbox · Programmatic SEO · Role Jobs
        </p>
        <h1 className="mt-1 text-2xl font-bold text-gray-900">
          Remote {roleName || slug} Jobs – Sandbox
        </h1>
        <p className="mt-2 text-sm text-gray-600">
          This sandbox page is used to prototype how we fetch and display job
          lists for a specific programmatic role slug before wiring everything
          into the production RoleTemplate v2.
        </p>
      </header>

      {hasJobs ? (
        <section aria-label="Job list" className="mt-2">
          <h2 className="mb-3 text-sm font-semibold text-gray-800">
            Active remote {roleName || slug} jobs (sandbox mock)
          </h2>
          <div>
            {jobs.map((job) => (
              <JobCard key={job.id} job={job} />
            ))}
          </div>
        </section>
      ) : (
        <section aria-label="Empty state" className="mt-4 rounded-lg border border-dashed border-gray-300 bg-gray-50 p-4">
          <h2 className="mb-2 text-sm font-semibold text-gray-800">
            No active remote {roleName || slug} jobs right now (sandbox)
          </h2>
          <p className="text-xs text-gray-600">
            This sandbox route is working correctly, but there are no mock jobs
            configured for this role slug yet. You can:
          </p>
          <ul className="mt-2 list-disc pl-5 text-xs text-gray-600">
            <li>
              Tambah entry di <code>MOCK_JOBS</code> dalam{" "}
              <code>lib/sandbox/programmatic/jobs/get-role-jobs.ts</code>.
            </li>
            <li>
              Atau nanti mengganti mock data dengan helper beneran dari{" "}
              <code>lib/jobs.ts</code> ketika sudah siap integrasi.
            </li>
          </ul>
          <p className="mt-3 text-xs text-gray-500">
            Di Phase 4 production, empty state untuk role tanpa job akan
            menampilkan related roles dari Knowledge Graph + navigasi alternatif.
          </p>
        </section>
      )}
    </main>
  );
}
