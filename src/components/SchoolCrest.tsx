import React from 'react';

interface SchoolCrestProps {
  className?: string;
}

export const SchoolCrest: React.FC<SchoolCrestProps> = ({ className = 'w-12 h-12' }) => {
  return (
    <svg
      viewBox="0 0 100 100"
      className={className}
      aria-label="Logo Tut Wuri Handayani SMA Negeri 1 Alalak"
      role="img"
    >
      <defs>
        <linearGradient id="crestOuter" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#38bdf8" />
          <stop offset="50%" stopColor="#0284c7" />
          <stop offset="100%" stopColor="#0369a1" />
        </linearGradient>
        <linearGradient id="crestInner" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#e0f2fe" />
        </linearGradient>
        <linearGradient id="crestGold" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fde047" />
          <stop offset="100%" stopColor="#eab308" />
        </linearGradient>
      </defs>

      {/* Outer Pentagon */}
      <polygon
        points="50,4 94,32 78,90 22,90 6,32"
        fill="url(#crestOuter)"
        stroke="#ffffff"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      {/* Inner Pentagon */}
      <polygon
        points="50,11 86,35 72,83 28,83 14,35"
        fill="url(#crestInner)"
        stroke="#0284c7"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      {/* Wings */}
      <path
        d="M24 52 C20 40, 26 30, 38 35 C34 42, 34 49, 41 56 C32 56, 26 55, 24 52 Z"
        fill="url(#crestGold)"
        stroke="#0369a1"
        strokeWidth="1.2"
      />
      <path
        d="M76 52 C80 40, 74 30, 62 35 C66 42, 66 49, 59 56 C68 56, 74 55, 76 52 Z"
        fill="url(#crestGold)"
        stroke="#0369a1"
        strokeWidth="1.2"
      />
      {/* Open Book */}
      <path
        d="M31 64 Q50 58 50 70 Q50 58 69 64 L66 76 Q50 70 50 78 Q50 70 34 76 Z"
        fill="#0284c7"
        stroke="#ffffff"
        strokeWidth="1.2"
      />
      {/* Torch & Flame */}
      <rect x="47" y="34" width="6" height="24" rx="2" fill="#0369a1" />
      <path
        d="M50 18 C55 24, 57 30, 50 35 C43 30, 45 24, 50 18 Z"
        fill="#f59e0b"
        stroke="#b45309"
        strokeWidth="0.8"
      />
      <circle cx="50" cy="27" r="2.2" fill="#fef08a" />
      {/* Banner Ribbon */}
      <path
        d="M26 76 Q50 84 74 76"
        fill="none"
        stroke="#0369a1"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  );
};
