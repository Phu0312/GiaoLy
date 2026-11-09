import React from 'react';
import { cn } from '@/utils/cn';

/**
 * Cute cartoon angel mascot & logo for "Bé Vui Học Giáo Lý – Little Faith Quiz"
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
      {/* Glowing Golden Halo */}
      <ellipse
        cx="60"
        cy="18"
        rx="22"
        ry="6.5"
        fill="none"
        stroke="#FACC15"
        strokeWidth="5"
      />
      {/* Cute Fluffy Wings */}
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
      {/* Robe */}
      <path
        d="M38 74 L82 74 L90 108 C90 112, 30 112, 30 108 Z"
        fill="#BDE7FF"
        stroke="#60A5FA"
        strokeWidth="2.5"
      />
      {/* Little Golden Cross Necklace */}
      <rect x="58" y="82" width="4" height="14" rx="2" fill="#F59E0B" />
      <rect x="54" y="86" width="12" height="4" rx="2" fill="#F59E0B" />
      {/* Head */}
      <circle
        cx="60"
        cy="52"
        r="24"
        fill="#FFE4D6"
        stroke="#FDBA74"
        strokeWidth="2.5"
      />
      {/* Soft Curly Hair */}
      <path
        d="M36 48 C35 30, 50 24, 60 26 C72 24, 85 30, 84 48 C80 38, 70 36, 60 37 C50 36, 40 38, 36 48 Z"
        fill="#92400E"
      />
      {/* Eyes */}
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
      {/* Rosy Cheeks */}
      <ellipse cx="44" cy="58" rx="4.5" ry="2.8" fill="#FDA4AF" opacity="0.75" />
      <ellipse cx="76" cy="58" rx="4.5" ry="2.8" fill="#FDA4AF" opacity="0.75" />
      {/* Smile */}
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
 * Floating background decorations: Clouds, Stars, Rainbow, Sunshine.
 * Subtle and child-friendly so they never distract from reading questions.
 */
export const FaithBackgroundDecorations: React.FC<{
  compact?: boolean;
}> = ({ compact = false }) => {
  return (
    <div
      className="pointer-events-none fixed inset-0 overflow-hidden z-0 select-none"
      aria-hidden="true"
    >
      {/* Top-left soft sun & rainbow */}
      <div className="absolute -top-10 -left-10 w-64 h-64 rounded-full bg-[#FFF1B8]/50 blur-2xl" />
      <div className="absolute top-6 left-8 opacity-75 animate-float-slow hidden sm:block">
        <svg width="110" height="65" viewBox="0 0 110 65">
          <path
            d="M10 60 A45 45 0 0 1 100 60"
            fill="none"
            stroke="#FFD6E7"
            strokeWidth="8"
            strokeLinecap="round"
          />
          <path
            d="M18 60 A37 37 0 0 1 92 60"
            fill="none"
            stroke="#FFF1B8"
            strokeWidth="8"
            strokeLinecap="round"
          />
          <path
            d="M26 60 A29 29 0 0 1 84 60"
            fill="none"
            stroke="#CFF5D2"
            strokeWidth="8"
            strokeLinecap="round"
          />
          <path
            d="M34 60 A21 21 0 0 1 76 60"
            fill="none"
            stroke="#BDE7FF"
            strokeWidth="8"
            strokeLinecap="round"
          />
        </svg>
      </div>

      {/* Cute Cloud Top Right */}
      <div className="absolute top-8 right-10 opacity-80 animate-float hidden md:block">
        <svg width="120" height="64" viewBox="0 0 120 64">
          <g fill="#FFFFFF">
            <circle cx="35" cy="38" r="20" />
            <circle cx="60" cy="28" r="24" />
            <circle cx="85" cy="38" r="18" />
            <rect x="35" y="34" width="50" height="24" rx="10" />
          </g>
        </svg>
      </div>

      {/* Twinkling Little Stars */}
      {!compact && (
        <>
          <div className="absolute top-1/4 left-6 text-amber-300/80 text-2xl animate-pulse hidden lg:block">
            ✦
          </div>
          <div className="absolute top-1/3 right-8 text-pink-300/80 text-xl animate-pulse hidden lg:block">
            ★
          </div>
          <div className="absolute bottom-20 left-10 text-sky-300/70 text-2xl animate-float hidden lg:block">
            ✦
          </div>
          <div className="absolute bottom-24 right-12 text-amber-300/80 text-2xl animate-float-slow hidden lg:block">
            ★
          </div>
        </>
      )}
    </div>
  );
};
