'use client';

import { useEffect, useRef } from 'react';

type AdUnitProps = {
  /** Ad slot ID from AdSense dashboard */
  slotId: string;
  /** Layout type: 'responsive' for banner ads, 'in-article' for in-article ads */
  layout?: 'responsive' | 'in-article';
  /** Additional CSS classes */
  className?: string;
};

declare global {
  interface Window {
    adsbygoogle?: { push: (params: Record<string, unknown>) => void }[];
  }
}

export function AdUnit({ slotId, layout = 'responsive', className }: AdUnitProps) {
  const ref = useRef<HTMLElement | null>(null);
  const pushedRef = useRef(false);

  const enabled =
    typeof window !== 'undefined' &&
    process.env.NEXT_PUBLIC_ADSENSE_ENABLED === 'true' &&
    !!process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID;

  useEffect(() => {
    if (!enabled) return;
    if (!ref.current) return;
    if (pushedRef.current) return; // Prevent multiple pushes

    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
      pushedRef.current = true;
    } catch (e) {
      // Silently fail - don't crash the app
      // console.debug('AdSense error', e);
    }
  }, [enabled, slotId]);

  if (!enabled) return null;

  const isInArticle = layout === 'in-article';

  return (
    <div className={className}>
      <ins
        ref={ref as any}
        className="adsbygoogle"
        style={{ display: 'block' }}
        data-ad-client={process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID}
        data-ad-slot={slotId}
        data-ad-format={isInArticle ? 'fluid' : 'auto'}
        data-full-width-responsive="true"
      />
    </div>
  );
}

