import { useId } from 'react';

interface JobmateLogoProps {
  size?: number;
  className?: string;
}

export function JobmateLogo({ size = 32, className = '' }: JobmateLogoProps) {
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9_-]/g, '');

  const bgId = `jm-bg-${uid}`;
  const leftId = `jm-left-${uid}`;
  const rightId = `jm-right-${uid}`;
  const accentId = `jm-accent-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <defs>
        <linearGradient id={bgId} x1="2" y1="2" x2="38" y2="38" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#312E81" />
          <stop offset="100%" stopColor="#1E1B4B" />
        </linearGradient>
        <linearGradient id={leftId} x1="8" y1="10" x2="20" y2="28" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#34D399" />
          <stop offset="100%" stopColor="#10B981" />
        </linearGradient>
        <linearGradient id={rightId} x1="32" y1="10" x2="20" y2="28" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#93C5FD" />
          <stop offset="100%" stopColor="#818CF8" />
        </linearGradient>
        <linearGradient id={accentId} x1="10" y1="20" x2="30" y2="33" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FBBF24" />
          <stop offset="100%" stopColor="#F97316" />
        </linearGradient>
      </defs>

      {/* Deep indigo squircle badge */}
      <rect x="2" y="2" width="36" height="36" rx="10" fill={`url(#${bgId})`} />
      <rect
        x="2.5"
        y="2.5"
        width="35"
        height="35"
        rx="9.5"
        stroke="rgba(255,255,255,0.22)"
        strokeWidth="1"
      />

      {/* Left partner (Emerald) forming left half of interlocking M */}
      <circle cx="12.75" cy="11.5" r="2.85" fill="#34D399" />
      <path
        d="M9.5 26.5V20.75C9.5 17.9 12.1 16.35 14.65 17.7L20 22.1"
        stroke={`url(#${leftId})`}
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Right partner (Sky-Indigo) forming right half of interlocking M */}
      <circle cx="27.25" cy="11.5" r="2.85" fill="#93C5FD" />
      <path
        d="M30.5 26.5V20.75C30.5 17.9 27.9 16.35 25.35 17.7L20 22.1"
        stroke={`url(#${rightId})`}
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Central handover spark diamond */}
      <path
        d="M20 18.6L23.4 22L20 25.4L16.6 22L20 18.6Z"
        fill={`url(#${accentId})`}
        stroke="#1E1B4B"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />

      {/* Unified "One Job" shared seat foundation bar */}
      <rect x="10.5" y="29.5" width="19" height="3.2" rx="1.6" fill={`url(#${accentId})`} />
    </svg>
  );
}
