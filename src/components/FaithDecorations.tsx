import React from 'react';
import { cn } from '@/utils/cn';

/**
 * Soft 3D Clay-Styled SVG Angel Mascot ("Classic Catholic Storybook" aesthetic).
 * Uses layered warm gradients and specular highlights without WebGL/Three.js.
 */
export const LittleAngelMascot: React.FC<{
  className?: string;
  mood?: 'happy' | 'cheering' | 'thinking';
}> = ({ className, mood = 'happy' }) => {
  const uid = React.useId().replace(/:/g, '');
  return (
    <svg
      viewBox="0 0 132 132"
      className={cn('w-16 h-16 select-none drop-shadow-md', className)}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={`halo-${uid}`} cx="50%" cy="40%" r="60%">
          <stop offset="0%" stopColor="#FFF6C4" />
          <stop offset="55%" stopColor="#F5DE9B" />
          <stop offset="100%" stopColor="#C7A46A" />
        </radialGradient>
        <radialGradient id={`skin-${uid}`} cx="38%" cy="32%" r="68%">
          <stop offset="0%" stopColor="#FFF3E8" />
          <stop offset="65%" stopColor="#FCE0CC" />
          <stop offset="100%" stopColor="#EBBE9E" />
        </radialGradient>
        <linearGradient id={`robe-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#DDF0F8" />
          <stop offset="55%" stopColor="#B9DDEB" />
          <stop offset="100%" stopColor="#92C1D6" />
        </linearGradient>
        <linearGradient id={`wing-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="70%" stopColor="#FFF7EA" />
          <stop offset="100%" stopColor="#EADBC6" />
        </linearGradient>
        <radialGradient id={`hair-${uid}`} cx="35%" cy="28%" r="70%">
          <stop offset="0%" stopColor="#8C674B" />
          <stop offset="65%" stopColor="#6B4C35" />
          <stop offset="100%" stopColor="#4B3424" />
        </radialGradient>
      </defs>

      {/* Soft ground shadow */}
      <ellipse cx="66" cy="121" rx="30" ry="5.5" fill="#5B4636" opacity="0.14" />

      {/* Glowing 3D Clay Halo */}
      <ellipse
        cx="66"
        cy="18"
        rx="23"
        ry="7"
        fill="none"
        stroke={`url(#halo-${uid})`}
        strokeWidth="6"
      />
      <ellipse
        cx="60"
        cy="15.5"
        rx="10"
        ry="2"
        fill="#FFFFFF"
        opacity="0.65"
      />

      {/* Clay Feathered Wings */}
      <path
        d="M35 69 C12 53, 8 81, 26 90 C17 97, 29 106, 44 94 Z"
        fill={`url(#wing-${uid})`}
        stroke="#D8C5AC"
        strokeWidth="2"
      />
      <path
        d="M97 69 C120 53, 124 81, 106 90 C115 97, 103 106, 88 94 Z"
        fill={`url(#wing-${uid})`}
        stroke="#D8C5AC"
        strokeWidth="2"
      />

      {/* Pastel Blue Tunic / Robe */}
      <path
        d="M43 78 C43 72, 89 72, 89 78 L97 112 C97 117, 35 117, 35 112 Z"
        fill={`url(#robe-${uid})`}
        stroke="#84B4CA"
        strokeWidth="2"
      />
      {/* Collar trim */}
      <path
        d="M50 76 Q66 85 82 76"
        fill="none"
        stroke="#FFF9EE"
        strokeWidth="4"
        strokeLinecap="round"
      />

      {/* Little Golden Cross Pendant */}
      <rect x="63.5" y="86" width="5" height="16" rx="2.5" fill="#C7A46A" />
      <rect x="59" y="90.5" width="14" height="5" rx="2.5" fill="#C7A46A" />

      {/* Soft Clay Head */}
      <circle
        cx="66"
        cy="54"
        r="25.5"
        fill={`url(#skin-${uid})`}
        stroke="#DFB495"
        strokeWidth="1.8"
      />
      {/* Specular highlight on forehead */}
      <ellipse cx="56" cy="39" rx="7" ry="3.5" fill="#FFFFFF" opacity="0.45" />

      {/* Warm Brown Storybook Curls */}
      <path
        d="M40 51 C38 30, 53 23, 66 25 C79 23, 94 30, 92 51 C87 39, 77 36, 66 37.5 C55 36, 45 39, 40 51 Z"
        fill={`url(#hair-${uid})`}
      />
      <circle cx="42" cy="46" r="5.5" fill={`url(#hair-${uid})`} />
      <circle cx="90" cy="46" r="5.5" fill={`url(#hair-${uid})`} />

      {/* Eyes */}
      {mood === 'cheering' ? (
        <>
          <path
            d="M52 54 Q56.5 48.5 61 54"
            fill="none"
            stroke="#3D2C1E"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <path
            d="M71 54 Q75.5 48.5 80 54"
            fill="none"
            stroke="#3D2C1E"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </>
      ) : (
        <>
          <circle cx="56" cy="54" r="3.6" fill="#3D2C1E" />
          <circle cx="76" cy="54" r="3.6" fill="#3D2C1E" />
          <circle cx="57.2" cy="52.6" r="1.3" fill="#FFFFFF" />
          <circle cx="77.2" cy="52.6" r="1.3" fill="#FFFFFF" />
        </>
      )}

      {/* Rosy Dusty-Pink Cheeks */}
      <ellipse cx="48.5" cy="61" rx="5" ry="3" fill="#EFCBD1" opacity="0.9" />
      <ellipse cx="83.5" cy="61" rx="5" ry="3" fill="#EFCBD1" opacity="0.9" />

      {/* Gentle Smile / Expression */}
      {mood === 'thinking' ? (
        <path
          d="M61 64 Q66 62.5 71 64"
          fill="none"
          stroke="#5B4636"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
      ) : (
        <path
          d="M58.5 62.5 Q66 69.5 73.5 62.5"
          fill="none"
          stroke="#5B4636"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
      )}

      {/* Clasped Praying / Welcoming Hands */}
      <ellipse cx="66" cy="100" rx="8.5" ry="5.5" fill={`url(#skin-${uid})`} stroke="#DFB495" strokeWidth="1.4" />
    </svg>
  );
};

/**
 * Subtle watercolor clouds & stars backdrop strictly for the Children's ABCD Game Stage.
 * Pointer-events-none and positioned around edges so it NEVER obscures questions or answers.
 */
export const FaithBackgroundDecorations: React.FC<{
  compact?: boolean;
}> = ({ compact = false }) => {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
    >
      {/* Soft top-left cloud & star */}
      <svg
        viewBox="0 0 220 110"
        className={cn(
          'absolute -left-6 top-14 text-[#FFFFFF] opacity-80',
          compact ? 'w-36' : 'w-48 sm:w-56'
        )}
      >
        <ellipse cx="88" cy="68" rx="62" ry="24" fill="#FFFFFF" />
        <ellipse cx="64" cy="54" rx="34" ry="22" fill="#FFFFFF" />
        <ellipse cx="116" cy="52" rx="38" ry="24" fill="#FFFFFF" />
        <polygon
          points="182,24 186,35 198,35 188,42 192,53 182,46 172,53 176,42 166,35 178,35"
          fill="#F5DE9B"
          stroke="#C7A46A"
          strokeWidth="1.2"
        />
      </svg>

      {/* Soft top-right cloud & Bethlehem star */}
      <svg
        viewBox="0 0 240 120"
        className={cn(
          'absolute -right-6 top-16 opacity-80',
          compact ? 'w-36' : 'w-48 sm:w-60'
        )}
      >
        <ellipse cx="145" cy="72" rx="64" ry="24" fill="#FFFFFF" />
        <ellipse cx="120" cy="56" rx="34" ry="22" fill="#FFFFFF" />
        <ellipse cx="172" cy="56" rx="36" ry="22" fill="#FFFFFF" />
        <path
          d="M46 18 L50 32 L64 36 L50 40 L46 54 L42 40 L28 36 L42 32 Z"
          fill="#F5DE9B"
          stroke="#C7A46A"
          strokeWidth="1.2"
        />
      </svg>
    </div>
  );
};

/**
 * Classic Catholic Storybook ornamental divider (muted gold star & warm line).
 */
export const StorybookOrnament: React.FC<{ className?: string }> = ({
  className,
}) => (
  <div
    aria-hidden="true"
    className={cn('flex items-center justify-center gap-2.5 text-[#C7A46A]', className)}
  >
    <span className="h-px w-10 sm:w-14 bg-[#DECAB0]" />
    <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 fill-current">
      <path d="M12 2l2.4 7.2L22 12l-7.6 2.8L12 22l-2.4-7.2L2 12l7.6-2.8L12 2z" />
    </svg>
    <span className="h-px w-10 sm:w-14 bg-[#DECAB0]" />
  </div>
);
