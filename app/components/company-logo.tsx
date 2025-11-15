'use client';

import { useState } from 'react';
import Image from 'next/image';

type CompanyLogoProps = {
  name: string;
  domain?: string | null;
  logoUrl?: string | null;
  className?: string;
  size?: 'small' | 'large';
};

export function CompanyLogo({ name, domain, logoUrl, className, size = 'small' }: CompanyLogoProps) {
  const [imageError, setImageError] = useState(false);
  const [logoDevError, setLogoDevError] = useState(false);

  const sizeClasses = size === 'large'
    ? 'h-16 w-16 md:h-20 md:w-20'
    : 'h-10 w-10';
  const textSizeClasses = size === 'large'
    ? 'text-lg'
    : 'text-sm';

  const sizeInPixels = size === 'large' ? 80 : 40;

  const initial = name?.trim()?.charAt(0)?.toUpperCase() || '?';
  const token = process.env.NEXT_PUBLIC_LOGODEV_TOKEN;
  const canUseLogoDev = domain && token && !logoDevError;

  // Priority 1: Use logo_url if available (can be data:image SVG or external URL)
  if (logoUrl && !imageError) {
    const containerClasses = className
      ? `flex-shrink-0 ${sizeClasses} rounded-xl overflow-hidden transition-transform hover:scale-105 ${className}`
      : `flex-shrink-0 ${sizeClasses} rounded-xl overflow-hidden transition-transform hover:scale-105`;

    return (
      <div className={containerClasses}>
        <Image
          src={logoUrl}
          alt={name}
          width={sizeInPixels}
          height={sizeInPixels}
          className="h-full w-full object-cover block"
          onError={() => setImageError(true)}
          unoptimized={logoUrl.startsWith('data:')}
        />
      </div>
    );
  }

  // Priority 2: Use Logo.dev if domain and token are available
  if (canUseLogoDev) {
    const src = `https://img.logo.dev/${domain}?token=${token}`;
    const containerClasses = className
      ? `flex-shrink-0 ${sizeClasses} rounded-xl overflow-hidden transition-transform hover:scale-105 ${className}`
      : `flex-shrink-0 ${sizeClasses} rounded-xl overflow-hidden transition-transform hover:scale-105`;

    return (
      <div className={containerClasses}>
        <Image
          src={src}
          alt={name}
          width={sizeInPixels}
          height={sizeInPixels}
          className="h-full w-full object-cover block"
          onError={() => setLogoDevError(true)}
        />
      </div>
    );
  }

  // Priority 3: Fallback to monogram
  const monogramClasses = className
    ? `flex-shrink-0 ${sizeClasses} flex items-center justify-center bg-slate-700 text-white font-semibold rounded-xl ${className}`
    : `flex-shrink-0 ${sizeClasses} flex items-center justify-center bg-slate-700 text-white font-semibold rounded-xl`;

  return (
    <div className={monogramClasses}>
      <span className={textSizeClasses}>
        {initial}
      </span>
    </div>
  );
}

