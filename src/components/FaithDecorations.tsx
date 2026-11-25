import React from 'react';
import { cn } from '@/utils/cn';

/**
 * Clean 2D SVG fallback for the Angel Mascot when WebGL is disabled or loading.
 */
export const LittleAngelMascot: React.FC<{
  className?: string;
  mood?: 'happy' | 'cheering' | 'thinking';
}> = ({ className, mood = 'happy' }) => {
  return (
    <svg
      viewBox="0 0 120 120"
      className={cn('w-16 h-16 select-none drop-shadow-sm', className)}
      aria-hidden="true"
    >
      <ellipse
        cx="60"
        cy="18"
        rx="22"
        ry="6.5"
        fill="none"
        stroke="#FACC15"
        strokeWidth="5"
      />
      <path
        d="M28 65 C10 52, 8 78, 25 84 C16 90, 26 98, 38 88 Z"
        fill="#FFFFFF"
        stroke="#93C5FD"
        strokeWidth="2.5"
      />
      <path
        d="M92 65 C110 52, 112 78, 95 84 C104 90, 94 98, 82 88 Z"
        fill="#FFFFFF"
        stroke="#93C5FD"
        strokeWidth="2.5"
      />
      <path
        d="M38 74 L82 74 L90 108 C90 112, 30 112, 30 108 Z"
        fill="#DBEAFE"
        stroke="#60A5FA"
        strokeWidth="2.5"
      />
      <rect x="58" y="82" width="4" height="14" rx="2" fill="#F59E0B" />
      <rect x="54" y="86" width="12" height="4" rx="2" fill="#F59E0B" />
      <circle
        cx="60"
        cy="52"
        r="24"
        fill="#FFE4D6"
        stroke="#FDBA74"
        strokeWidth="2.5"
      />
      <path
        d="M36 48 C35 30, 50 24, 60 26 C72 24, 85 30, 84 48 C80 38, 70 36, 60 37 C50 36, 40 38, 36 48 Z"
        fill="#92400E"
      />
      {mood === 'cheering' ? (
        <>
          <path
            d="M47 51 Q51 46 55 51"
            fill="none"
            stroke="#1E293B"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <path
            d="M65 51 Q69 46 73 51"
            fill="none"
            stroke="#1E293B"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </>
      ) : (
        <>
          <circle cx="50" cy="51" r="3.5" fill="#1E293B" />
          <circle cx="70" cy="51" r="3.5" fill="#1E293B" />
          <circle cx="51" cy="49.5" r="1.2" fill="#FFFFFF" />
          <circle cx="71" cy="49.5" r="1.2" fill="#FFFFFF" />
        </>
      )}
      <ellipse cx="44" cy="58" rx="4.5" ry="2.8" fill="#FDA4AF" opacity="0.75" />
      <ellipse cx="76" cy="58" rx="4.5" ry="2.8" fill="#FDA4AF" opacity="0.75" />
      <path
        d="M53 60 Q60 67 67 60"
        fill="none"
        stroke="#1E293B"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
    </svg>
  );
};

/**
 * Deprecated decorative cloud/star layer removed in 3D redesign to keep
 * the classroom and catechist UI clean and distraction-free.
 */
export const FaithBackgroundDecorations: React.FC<{
  compact?: boolean;
}> = () => null;
