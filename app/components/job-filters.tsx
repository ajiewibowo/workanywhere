'use client';

import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';

interface FilterPillProps {
  href: string;
  isActive: boolean;
  children: React.ReactNode;
}

function FilterPill({ href, isActive, children }: FilterPillProps) {
  return (
    <Link
      href={href}
      className={`px-3 py-1 rounded-full text-sm font-medium transition-colors whitespace-nowrap ${
        isActive
          ? 'bg-emerald-500 text-black'
          : 'bg-muted text-muted-foreground hover:bg-accent hover:text-foreground'
      }`}
    >
      {children}
    </Link>
  );
}

export function JobFilters() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const q = searchParams.get('q') || '';
  const atsOnly = searchParams.get('atsOnly') === 'true';
  const skill = searchParams.get('skill') || '';
  const sort = searchParams.get('sort') || 'posted';

  function buildSortUrl(sortValue: string) {
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (skill) params.set('skill', skill);
    if (atsOnly) params.set('atsOnly', 'true');
    if (sortValue !== 'posted') params.set('sort', sortValue);
    return `/?${params.toString()}`;
  }

  function toggleAtsOnly() {
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (skill) params.set('skill', skill);
    if (!atsOnly) {
      params.set('atsOnly', 'true');
    }
    if (sort && sort !== 'posted') params.set('sort', sort);
    router.push(`/?${params.toString()}`);
  }

  return (
    <div className="inline-flex md:flex md:flex-nowrap items-center gap-2 whitespace-nowrap">
      <FilterPill href={buildSortUrl('posted')} isActive={sort === 'posted'}>
        Posted date
      </FilterPill>

      <FilterPill href={buildSortUrl('recent')} isActive={sort === 'recent'}>
        Recently added
      </FilterPill>

      <label className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-muted text-muted-foreground hover:bg-accent hover:text-foreground cursor-pointer transition-colors whitespace-nowrap">
        <input
          type="checkbox"
          className="h-3 w-3 rounded border-border bg-background text-primary accent-emerald-500"
          checked={atsOnly}
          onChange={toggleAtsOnly}
        />
        <span className="text-sm font-medium whitespace-nowrap">Verified/ATS jobs</span>
      </label>
    </div>
  );
}
