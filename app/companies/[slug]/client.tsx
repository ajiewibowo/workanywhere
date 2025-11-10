'use client';

import { useEffect } from 'react';
import { event } from '@/lib/gtag';

interface CompanyAnalyticsProps {
  companySlug: string;
  openPositions?: number;
}

export default function CompanyAnalytics({ companySlug, openPositions }: CompanyAnalyticsProps) {
  useEffect(() => {
    if (!companySlug) return;

    event('view_company', {
      company_slug: companySlug,
      open_positions: openPositions,
    });
  }, [companySlug, openPositions]);

  return null;
}

