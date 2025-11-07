'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';

const EMPLOYMENT_TYPES = [
  { label: 'All', value: '' },
  { label: 'Full-time', value: 'full_time' },
  { label: 'Part-time', value: 'part_time' },
  { label: 'Contract', value: 'contract' },
] as const;

export function JobFilters() {
  const searchParams = useSearchParams();
  const currentEmploymentType = searchParams.get('employment_type') || '';
  const q = searchParams.get('q') || '';

  function buildUrl(employmentType: string) {
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (employmentType) params.set('employment_type', employmentType);
    return `/?${params.toString()}`;
  }

  return (
    <div className="flex flex-wrap gap-2 text-xs md:text-sm">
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
    </div>
  );
}

