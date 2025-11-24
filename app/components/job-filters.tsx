'use client';

import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';

const EMPLOYMENT_TYPES = [
  { label: 'All', value: '' },
  { label: 'Full-time', value: 'full_time' },
  { label: 'Part-time', value: 'part_time' },
  { label: 'Contract', value: 'contract' },
] as const;

export function JobFilters() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const currentEmploymentType = searchParams.get('employment_type') || '';
  const q = searchParams.get('q') || '';
  const atsOnly = searchParams.get('atsOnly') === 'true';
  const skill = searchParams.get('skill') || '';
  const sort = searchParams.get('sort') || 'posted';

  function buildUrl(employmentType: string, includeAtsOnly?: boolean) {
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (employmentType) params.set('employment_type', employmentType);
    if (skill) params.set('skill', skill);
    if (includeAtsOnly !== undefined ? includeAtsOnly : atsOnly) {
      params.set('atsOnly', 'true');
    }
    if (sort && sort !== 'posted') params.set('sort', sort);
    return `/?${params.toString()}`;
  }

  function buildSortUrl(sortValue: string) {
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (currentEmploymentType) params.set('employment_type', currentEmploymentType);
    if (skill) params.set('skill', skill);
    if (atsOnly) params.set('atsOnly', 'true');
    if (sortValue !== 'posted') params.set('sort', sortValue);
    return `/?${params.toString()}`;
  }

  function toggleAtsOnly() {
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (currentEmploymentType) params.set('employment_type', currentEmploymentType);
    if (skill) params.set('skill', skill);
    if (!atsOnly) {
      params.set('atsOnly', 'true');
    }
    if (sort && sort !== 'posted') params.set('sort', sort);
    router.push(`/?${params.toString()}`);
  }

  return (
    <div className="flex flex-wrap items-center gap-3 text-xs md:text-sm">
      {EMPLOYMENT_TYPES.map((type) => {
        const isActive = currentEmploymentType === type.value;
        return (
          <Link
            key={type.value}
            href={buildUrl(type.value)}
            className={`px-3 py-1.5 rounded-full font-medium transition-colors ${
              isActive
                ? 'bg-emerald-500 text-black'
                : 'bg-muted text-muted-foreground hover:bg-accent hover:text-foreground'
            }`}
          >
            {type.label}
          </Link>
        );
      })}

      <div className="flex items-center gap-1.5 px-2 py-1 rounded-full bg-muted/50 border border-border">
        <Link
          href={buildSortUrl('posted')}
          className={`px-2.5 py-0.5 rounded-full font-medium transition-colors ${
            sort === 'posted'
              ? 'bg-emerald-500 text-black'
              : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          Posted date
        </Link>
        <Link
          href={buildSortUrl('recent')}
          className={`px-2.5 py-0.5 rounded-full font-medium transition-colors ${
            sort === 'recent'
              ? 'bg-emerald-500 text-black'
              : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          Recently added
        </Link>
      </div>

      <label className="hidden md:inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-muted text-muted-foreground hover:bg-accent hover:text-foreground cursor-pointer transition-colors">
        <input
          type="checkbox"
          className="h-3 w-3 rounded border-border bg-background text-primary accent-emerald-500"
          checked={atsOnly}
          onChange={toggleAtsOnly}
        />
        <span className="text-xs md:text-sm font-medium">Show only verified/ATS jobs</span>
      </label>
    </div>
  );
}
