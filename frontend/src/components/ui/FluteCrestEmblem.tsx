import React from 'react';

/**
 * Minimalist Krishna Bansuri & Mor Pankh (Peacock Feather) micro-emblem.
 * Rendered as a tiny, refined vector flourish inside ReportFlow generation & dispatch actions.
 */
export function FluteCrestEmblem({
  active = false,
  className = 'w-4 h-4',
}: {
  active?: boolean;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={`${className} ${active ? 'animate-pulse' : ''}`}
    >
      {/* Stylized Peacock Feather (Mor Pankh) arch */}
      <path
        d="M20.5 4.2C24.8 4.6 27.6 8.2 26.8 12.2C26.1 15.8 22.3 18 18.8 16.9C16.2 16 15.6 12.5 17.5 10.5"
        stroke="#059669"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      <ellipse cx="21.6" cy="10.4" rx="3.1" ry="2.6" transform="rotate(-22 21.6 10.4)" fill="#0F766E" />
      <circle cx="21.7" cy="10.3" r="1.25" fill="#1D4ED8" />
      <circle cx="21.9" cy="10.1" r="0.55" fill="#FDE68A" />

      {/* Slender Bansuri Flute */}
      <path
        d="M4.5 23.5L23.5 14.2"
        stroke="#D97706"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <path
        d="M4.5 23.5L23.5 14.2"
        stroke="#FEF3C7"
        strokeWidth="0.9"
        strokeLinecap="round"
        strokeDasharray="1.5 2.5"
      />
      {/* Flute finger nodes */}
      <circle cx="9.6" cy="21" r="0.7" fill="#78350F" />
      <circle cx="12.6" cy="19.5" r="0.7" fill="#78350F" />
      <circle cx="15.6" cy="18.1" r="0.7" fill="#78350F" />

      {/* Soft harmonic chime spark when active */}
      <circle
        cx="8.5"
        cy="12"
        r={active ? '1.6' : '1.1'}
        fill="#F59E0B"
        opacity={active ? '0.95' : '0.65'}
      />
      <circle
        cx="13"
        cy="8.5"
        r={active ? '1.2' : '0.8'}
        fill="#10B981"
        opacity={active ? '0.9' : '0.5'}
      />
    </svg>
  );
}
