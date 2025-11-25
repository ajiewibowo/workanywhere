'use client';

import { usePathname } from 'next/navigation';
import { AdUnit } from '@/app/_components/ads/AdUnit';
import { ADSENSE_SLOTS } from '@/lib/adsense';

type FooterAdProps = {
  className?: string;
};

/**
 * FooterAd component that displays AdSense ads in the footer
 * 
 * Features:
 * - Only shows on public pages (excludes /admin routes)
 * - Respects NEXT_PUBLIC_ADSENSE_ENABLED feature flag
 * - Automatically hidden if AdSense is disabled
 */
export function FooterAd({ className }: FooterAdProps) {
  const pathname = usePathname();
  
  // Don't show ads on admin pages
  if (pathname?.startsWith('/admin')) {
    return null;
  }

  return (
    <div className={className}>
      <AdUnit
        slotId={ADSENSE_SLOTS.FOOTER_GLOBAL}
        layout="responsive"
        className="max-w-5xl mx-auto my-4"
      />
    </div>
  );
}

