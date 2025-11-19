'use client';

import { useState } from 'react';
import Image from 'next/image';

type CompanyLogoProps = {
  name: string;
  logoUrl?: string | null;
  domain?: string | null;
  className?: string;
  size?: 'small' | 'large';
};

export function CompanyLogo({ name, logoUrl, domain, className, size = 'small' }: CompanyLogoProps) {
  const [imageError, setImageError] = useState(false);
  const [fallbackIndex, setFallbackIndex] = useState(0);

  const sizeClasses = size === 'large'
    ? 'h-16 w-16 md:h-20 md:w-20'
    : 'h-10 w-10';
  const textSizeClasses = size === 'large'
    ? 'text-lg'
    : 'text-sm';

  const sizeInPixels = size === 'large' ? 80 : 40;

  const initial = name?.trim()?.charAt(0)?.toUpperCase() || '?';

  // Normalize logoUrl: treat empty strings as null
  // Also filter out Remotive URLs (broken due to Cloudflare)
  let normalizedLogoUrl = logoUrl && logoUrl.trim() !== '' ? logoUrl.trim() : null;
  if (normalizedLogoUrl && normalizedLogoUrl.toLowerCase().includes('remotive.com')) {
    normalizedLogoUrl = null;
  }

  // Build fallback URLs from domain (Google favicon only)
  // Logo Pipeline V3: Only used if NO logo from DB
  const domainFallbacks = !normalizedLogoUrl && domain
    ? [
        `https://www.google.com/s2/favicons?domain=${domain}&sz=128`,
      ]
    : [];

  // Priority 1: Use logo_url if available (from database - can be data:image SVG or external URL)
  // Always render image if logoUrl exists and hasn't errored
  // Includes fallback SVG 2 letters from Logo Pipeline V3
  if (normalizedLogoUrl && !imageError) {
    const containerClasses = className
      ? `flex-shrink-0 ${sizeClasses} flex items-center justify-center rounded-xl overflow-hidden bg-slate-100 shadow-sm transition-transform hover:scale-105 ${className}`
      : `flex-shrink-0 ${sizeClasses} flex items-center justify-center rounded-xl overflow-hidden bg-slate-100 shadow-sm transition-transform hover:scale-105`;

    const isDataUrl = normalizedLogoUrl.startsWith('data:');
    const isHttp = normalizedLogoUrl.startsWith('http://') || normalizedLogoUrl.startsWith('https://');

    // Use plain <img> for external HTTP(S) URLs to avoid next/image domain restrictions
    if (isHttp) {
      return (
        <div className={containerClasses}>
          <img
            src={normalizedLogoUrl}
            alt={`${name} logo`}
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
          src={normalizedLogoUrl}
          alt={`${name} logo`}
          width={sizeInPixels}
          height={sizeInPixels}
          className="h-full w-full object-contain block"
          onError={() => setImageError(true)}
          unoptimized={isDataUrl}
        />
      </div>
    );
  }

  // Priority 2: Try domain-based fallback URLs (Google favicon only)
  if (domainFallbacks.length > 0 && fallbackIndex < domainFallbacks.length) {
    const currentFallbackUrl = domainFallbacks[fallbackIndex];
    const containerClasses = className
      ? `flex-shrink-0 ${sizeClasses} flex items-center justify-center rounded-xl overflow-hidden bg-slate-100 shadow-sm transition-transform hover:scale-105 ${className}`
      : `flex-shrink-0 ${sizeClasses} flex items-center justify-center rounded-xl overflow-hidden bg-slate-100 shadow-sm transition-transform hover:scale-105`;

    return (
      <div className={containerClasses}>
        <img
          src={currentFallbackUrl}
          alt={name}
          className="h-full w-full object-contain block"
          loading="lazy"
          onError={() => setFallbackIndex((prev) => prev + 1)}
        />
      </div>
    );
  }

  // Priority 3: Fallback to monogram (single letter avatar)
  // Hanya dipakai kalau BENAR-BENAR tidak ada logo di DB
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
