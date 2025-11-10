'use client';

import { useEffect } from 'react';
import { event } from '@/lib/gtag';

interface JobAnalyticsProps {
  jobSlug: string;
  companySlug?: string;
  source?: string;
}

export default function JobAnalytics({ jobSlug, companySlug, source }: JobAnalyticsProps) {
  useEffect(() => {
    if (!jobSlug) return;

    event('view_job', {
      job_slug: jobSlug,
      company_slug: companySlug,
      source,
    });
  }, [jobSlug, companySlug, source]);

  return null;
}

