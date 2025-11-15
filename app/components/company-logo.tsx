'use client';

import { useState } from 'react';
import Image from 'next/image';

type CompanyLogoProps = {
  name: string;
  logoUrl?: string | null;
  className?: string;
  size?: 'small' | 'large';
};

export function CompanyLogo({ name, logoUrl, className, size = 'small' }: CompanyLogoProps) {
  const [imageError, setImageError] = useState(false);

  const sizeClasses = size === 'large'
    ? 'h-16 w-16 md:h-20 md:w-20'
    : 'h-10 w-10';
  const textSizeClasses = size === 'large'
    ? 'text-lg'
    : 'text-sm';

  const sizeInPixels = size === 'large' ? 80 : 40;

  const initial = name?.trim()?.charAt(0)?.toUpperCase() || '?';

  // Priority 1: Use logo_url if available (from database - can be data:image SVG or external URL)
  if (logoUrl && !imageError) {
    const containerClasses = className
      ? `flex-shrink-0 ${sizeClasses} flex items-center justify-center rounded-xl overflow-hidden bg-slate-100 shadow-sm transition-transform hover:scale-105 ${className}`
      : `flex-shrink-0 ${sizeClasses} flex items-center justify-center rounded-xl overflow-hidden bg-slate-100 shadow-sm transition-transform hover:scale-105`;

    const isDataUrl = logoUrl.startsWith('data:');
    const isHttp = logoUrl.startsWith('http://') || logoUrl.startsWith('https://');

    // Use plain <img> for external HTTP(S) URLs to avoid next/image domain restrictions
    if (isHttp) {
      return (
        <div className={containerClasses}>
          <img
            src={logoUrl}
            alt={name}
            className="h-full w-full object-contain block"
            loading="lazy"
            onError={() => setImageError(true)}
          />
        </div>
      );
    }

    // Use next/image for data URLs or internal paths
    return (
      <div className={containerClasses}>
        <Image
          src={logoUrl}
          alt={name}
          width={sizeInPixels}
          height={sizeInPixels}
          className="h-full w-full object-contain block"
          onError={() => setImageError(true)}
          unoptimized={isDataUrl}
        />
      </div>
    );
  }

  // Priority 2: Fallback to monogram (single letter avatar)
  const monogramClasses = className
    ? `flex-shrink-0 ${sizeClasses} flex items-center justify-center bg-slate-700 text-white font-semibold rounded-xl shadow-sm ${className}`
    : `flex-shrink-0 ${sizeClasses} flex items-center justify-center bg-slate-700 text-white font-semibold rounded-xl shadow-sm`;

  return (
    <div className={monogramClasses}>
      <span className={textSizeClasses}>
        {initial}
      </span>
    </div>
  );
}
