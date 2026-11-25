import React from 'react';

interface BrandLogoProps {
  className?: string;
}

/**
 * Exact same YT Craft Edits brand icon used in /public/favicon.svg
 * so the browser tab favicon and in-app brand mark match 100%.
 */
export function BrandLogo({ className = 'w-8 h-8' }: BrandLogoProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <defs>
        <linearGradient id="ytce-logo-bg" x1="6" y1="4" x2="58" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#2563EB" />
          <stop offset="100%" stopColor="#1E3A8A" />
        </linearGradient>
        <linearGradient id="ytce-logo-accent" x1="36" y1="12" x2="54" y2="30" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FF4D6D" />
          <stop offset="100%" stopColor="#EF4444" />
        </linearGradient>
      </defs>

      <rect x="2" y="2" width="60" height="60" rx="16" fill="url(#ytce-logo-bg)" />
      <rect x="3" y="3" width="58" height="58" rx="15" stroke="#FFFFFF" strokeOpacity="0.18" strokeWidth="1.5" />

      <path
        d="M21 17.8C21 16 22.95 14.9 24.5 15.8L44.2 27.2C45.75 28.1 45.75 30.3 44.2 31.2L24.5 42.6C22.95 43.5 21 42.4 21 40.6V17.8Z"
        fill="#FFFFFF"
      />

      <path
        d="M34.5 21.5L47.8 29.2C49.2 30 49.2 32 47.8 32.8L40.4 37.1L34.5 21.5Z"
        fill="url(#ytce-logo-accent)"
      />

      <path
        d="M49 11.5L50.5 15.5L54.5 17L50.5 18.5L49 22.5L47.5 18.5L43.5 17L47.5 15.5L49 11.5Z"
        fill="#FDE047"
      />

      <rect x="16" y="49" width="32" height="4" rx="2" fill="#FFFFFF" fillOpacity="0.28" />
      <rect x="16" y="49" width="18" height="4" rx="2" fill="#FFFFFF" />
      <circle cx="34" cy="51" r="3" fill="#FF4D6D" stroke="#FFFFFF" strokeWidth="1.4" />
    </svg>
  );
}
