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
    ? 'w-16 h-16 md:w-20 md:h-20' 
    : 'w-12 h-12';
  const textSizeClasses = size === 'large' 
    ? 'text-lg' 
    : 'text-sm';
  
  const sizeInPixels = size === 'large' ? 80 : 48;

  const initial = name?.trim()?.charAt(0)?.toUpperCase() || '?';
  const token = process.env.NEXT_PUBLIC_LOGODEV_TOKEN;
  const canUseLogoDev = domain && token && !logoDevError;

  // Priority 1: Use logo_url if available
  if (logoUrl && !imageError) {
    const containerClasses = className 
      ? `flex-shrink-0 ${sizeClasses} rounded-xl overflow-hidden bg-white flex items-center justify-center transition-transform hover:scale-105 ${className}`
      : `flex-shrink-0 ${sizeClasses} rounded-xl overflow-hidden bg-white flex items-center justify-center transition-transform hover:scale-105`;

    return (
      <div className={containerClasses}>
        <Image
          src={logoUrl}
          alt={name}
          width={sizeInPixels}
          height={sizeInPixels}
          className="w-full h-full object-cover"
          onError={() => setImageError(true)}
        />
      </div>
    );
  }

  // Priority 2: Use Logo.dev if domain and token are available
  if (canUseLogoDev) {
    const src = `https://img.logo.dev/${domain}?token=${token}`;
    const containerClasses = className 
      ? `flex-shrink-0 ${sizeClasses} rounded-xl overflow-hidden bg-white flex items-center justify-center transition-transform hover:scale-105 ${className}`
      : `flex-shrink-0 ${sizeClasses} rounded-xl overflow-hidden bg-white flex items-center justify-center transition-transform hover:scale-105`;

    return (
      <div className={containerClasses}>
        <Image
          src={src}
          alt={name}
          width={sizeInPixels}
          height={sizeInPixels}
          className="w-full h-full object-cover"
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

