import React from 'react';
import { GameModeId } from '@/types/quiz';

/**
 * Stylized 3D clay-inspired isometric artworks for the 4 game mode cards.
 * Uses clean lighting, soft depth, and coherent pastel classroom tones.
 */
export const GameModeArtwork: React.FC<{
  mode: GameModeId;
  className?: string;
}> = ({ mode, className = 'w-20 h-20' }) => {
  switch (mode) {
    case 'classic-quiz':
      return (
        <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="gm-sky" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#60A5FA" />
              <stop offset="100%" stopColor="#2563EB" />
            </linearGradient>
          </defs>
          {/* Soft floor shadow */}
          <ellipse cx="60" cy="106" rx="42" ry="7" fill="#CBD5E1" opacity="0.6" />
          {/* Four floating clay tiles A B C D in isometric grid */}
          <g transform="translate(18, 22)">
            {/* Tile A */}
            <rect x="0" y="6" width="38" height="36" rx="10" fill="#1D4ED8" />
            <rect x="0" y="0" width="38" height="36" rx="10" fill="url(#gm-sky)" />
            <text x="19" y="24" textAnchor="middle" fill="#FFFFFF" fontSize="18" fontWeight="800">
              A
            </text>

            {/* Tile B */}
            <rect x="46" y="6" width="38" height="36" rx="10" fill="#BE185D" />
            <rect x="46" y="0" width="38" height="36" rx="10" fill="#F43F5E" />
            <text x="65" y="24" textAnchor="middle" fill="#FFFFFF" fontSize="18" fontWeight="800">
              B
            </text>

            {/* Tile C */}
            <rect x="0" y="50" width="38" height="36" rx="10" fill="#B45309" />
            <rect x="0" y="44" width="38" height="36" rx="10" fill="#F59E0B" />
            <text x="19" y="68" textAnchor="middle" fill="#FFFFFF" fontSize="18" fontWeight="800">
              C
            </text>

            {/* Tile D */}
            <rect x="46" y="50" width="38" height="36" rx="10" fill="#047857" />
            <rect x="46" y="44" width="38" height="36" rx="10" fill="#10B981" />
            <text x="65" y="68" textAnchor="middle" fill="#FFFFFF" fontSize="18" fontWeight="800">
              D
            </text>
          </g>
        </svg>
      );

    case 'mystery-tiles':
      return (
        <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
          <ellipse cx="60" cy="106" rx="44" ry="7" fill="#CBD5E1" opacity="0.6" />
          {/* Wooden outer 3D frame */}
          <rect x="16" y="18" width="88" height="82" rx="14" fill="#9A3412" />
          <rect x="16" y="14" width="88" height="80" rx="14" fill="#EA580C" />
          <rect x="22" y="20" width="76" height="68" rx="10" fill="#FEF3C7" />

          {/* Hinged 3D Doors */}
          <rect x="25" y="24" width="33" height="28" rx="6" fill="#3B82F6" />
          <circle cx="53" cy="38" r="2.5" fill="#FDE047" />

          <rect x="62" y="24" width="33" height="28" rx="6" fill="#EC4899" />
          <circle cx="90" cy="38" r="2.5" fill="#FDE047" />

          <rect x="25" y="56" width="33" height="28" rx="6" fill="#10B981" />
          <circle cx="53" cy="70" r="2.5" fill="#FDE047" />

          {/* Open Door revealing Golden Star */}
          <polygon
            points="78,58 81,66 89,67 83,72 85,80 78,76 71,80 73,72 67,67 75,66"
            fill="#F59E0B"
          />
          <polygon points="62,56 71,52 71,82 62,84" fill="#8B5CF6" />
        </svg>
      );

    case 'lucky-wheel':
      return (
        <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
          <ellipse cx="60" cy="109" rx="34" ry="6" fill="#CBD5E1" opacity="0.65" />
          {/* 3D Stand */}
          <path d="M46 105 L56 76 L64 76 L74 105 Z" fill="#B45309" />
          {/* Outer Rim & Thickness */}
          <circle cx="60" cy="60" r="40" fill="#D97706" />
          <circle cx="60" cy="56" r="40" fill="#FBBF24" />
          {/* Colored Slices */}
          <path d="M60 56 L60 22 A34 34 0 0 1 94 56 Z" fill="#60A5FA" />
          <path d="M60 56 L94 56 A34 34 0 0 1 60 90 Z" fill="#F472B6" />
          <path d="M60 56 L60 90 A34 34 0 0 1 26 56 Z" fill="#34D399" />
          <path d="M60 56 L26 56 A34 34 0 0 1 60 22 Z" fill="#A78BFA" />
          {/* Center Hub */}
          <circle cx="60" cy="56" r="10" fill="#FFFFFF" stroke="#F59E0B" strokeWidth="3" />
          <circle cx="60" cy="56" r="4" fill="#F59E0B" />
          {/* Top 3D Pointer */}
          <polygon points="60,26 52,10 68,10" fill="#E11D48" stroke="#FFFFFF" strokeWidth="2" />
        </svg>
      );

    case 'mount-sinai':
      return (
        <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
          <ellipse cx="60" cy="106" rx="46" ry="7" fill="#CBD5E1" opacity="0.65" />
          {/* Valley Base Island */}
          <path d="M14 96 C20 84 100 84 106 96 C100 105 20 105 14 96 Z" fill="#34D399" />
          {/* Stylized 3D Mountain Layers */}
          <polygon points="22,94 60,20 98,94" fill="#D97706" />
          <polygon points="30,94 60,20 90,94" fill="#F59E0B" />
          <polygon points="48,44 60,20 72,44 65,40 60,46 55,40" fill="#FEF3C7" />
          {/* Winding Trail */}
          <path
            d="M38 92 C48 80 72 78 68 64 C65 54 52 52 58 38"
            fill="none"
            stroke="#FFFBEB"
            strokeWidth="5"
            strokeLinecap="round"
          />
          {/* Summit Star */}
          <polygon
            points="60,8 62.5,14 69,14.5 64,18.5 65.5,25 60,21.5 54.5,25 56,18.5 51,14.5 57.5,14"
            fill="#FBBF24"
          />
          {/* Cute Pilgrim Character at mid-trail */}
          <circle cx="68" cy="60" r="5" fill="#FDBA74" />
          <path d="M63 65 L73 65 L75 74 L61 74 Z" fill="#2563EB" />
        </svg>
      );
  }
};
