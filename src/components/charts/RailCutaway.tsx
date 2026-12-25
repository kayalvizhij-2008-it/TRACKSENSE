import { motion } from 'framer-motion';
import type { DefectClass } from '../../types';
import { useReducedMotion } from '../../hooks/useReducedMotion';

const RAIL_PATH =
  'M100 44 H140 L146 52 V64 L134 74 L126 80 V132 L146 142 L160 152 V166 L150 172 H90 L80 166 V152 L94 142 L114 132 V80 L106 74 L94 64 V52 Z';

const CLASS_TINT: Record<DefectClass, string> = {
  'Healthy Rail': '#20C982',
  'Normal Weld': '#C6AD78',
  'Subsurface Void': '#EBA43B',
  'Surface Spalling': '#EA514A',
};

interface RailCutawayProps {
  cls: DefectClass;
  className?: string;
  /** hide the inner caption for small cards */
  compact?: boolean;
}

/**
 * Interactive-style SVG rail cross-section that explains the four
 * classification labels. Explanatory illustration only — not a physical
 * simulation or measured cross-section.
 */
export function RailCutaway({ cls, className = '', compact = false }: RailCutawayProps) {
  const reduced = useReducedMotion();
  const tint = CLASS_TINT[cls];
  const uid = cls.replace(/\s/g, '');
  const scanAnimate = reduced ? { y1: 110, y2: 122 } : { y1: [44, 166, 44], y2: [56, 178, 56] };

  return (
    <svg viewBox="0 0 240 200" className={`h-auto w-full ${className}`} role="img" aria-label={`${cls} rail cutaway illustration`}>
      <defs>
        <linearGradient id={`railBody-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#294736" />
          <stop offset="45%" stopColor="#16281f" />
          <stop offset="100%" stopColor="#0b1510" />
        </linearGradient>
        <radialGradient id={`glow-${uid}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={tint} stopOpacity="0.55" />
          <stop offset="100%" stopColor={tint} stopOpacity="0" />
        </radialGradient>
        <clipPath id={`clip-${uid}`}>
          <path d={RAIL_PATH} />
        </clipPath>
        <pattern id={`weld-${uid}`} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
          <line x1="0" y1="0" x2="0" y2="6" stroke="#C6AD78" strokeWidth="1.4" strokeOpacity="0.55" />
        </pattern>
      </defs>

      {/* engineering grid backdrop */}
      <g opacity="0.35">
        {Array.from({ length: 9 }, (_, i) => (
          <line key={`v${i}`} x1={24 + i * 24} y1="18" x2={24 + i * 24} y2="190" stroke="#91D9B2" strokeOpacity="0.1" strokeWidth="1" />
        ))}
        {Array.from({ length: 7 }, (_, i) => (
          <line key={`h${i}`} x1="18" y1={20 + i * 28} x2="222" y2={20 + i * 28} stroke="#91D9B2" strokeOpacity="0.1" strokeWidth="1" />
        ))}
      </g>

      {/* ambient tint glow */}
      <circle cx="120" cy="108" r="84" fill={`url(#glow-${uid})`} opacity={cls === 'Healthy Rail' ? 0.4 : 0.62} />

      {/* rail body */}
      <path d={RAIL_PATH} fill={`url(#railBody-${uid})`} stroke="#91D9B2" strokeOpacity="0.55" strokeWidth="1.6" />
      {/* railhead sheen */}
      <path d="M100 46 H140 L143 52 H97 Z" fill="#91D9B2" opacity="0.22" />
      {/* centre line */}
      <line x1="120" y1="40" x2="120" y2="184" stroke="#91D9B2" strokeOpacity="0.22" strokeDasharray="3 4" strokeWidth="1" />
      {/* head/web/foot brackets */}
      <g stroke="#91D9B2" strokeOpacity="0.45" strokeWidth="1" fill="none">
        <path d="M62 44 H74 M62 74 H74" />
        <path d="M58 80 H74 M58 132 H74" />
        <path d="M62 142 H74 M62 172 H74" />
      </g>
      <g fontSize="8" fill="#A0AAA1" fontFamily="ui-monospace, Menlo, monospace">
        <text x="34" y="47">HEAD</text>
        <text x="34" y="110">WEB</text>
        <text x="34" y="161">FOOT</text>
      </g>

      {/* class-specific overlay */}
      <g clipPath={`url(#clip-${uid})`}>
        {cls === 'Normal Weld' && (
          <g>
            <rect x="102" y="40" width="36" height="136" fill={`url(#weld-${uid})`} />
            <rect x="112" y="40" width="16" height="136" fill="#C6AD78" opacity="0.16" />
          </g>
        )}

        {cls === 'Subsurface Void' && (
          <g>
            {/* fatigue crack from railhead into the web */}
            <path d="M126 58 L121 74 L128 90 L118 106 L123 118" fill="none" stroke="#FFE2A8" strokeWidth="1.8" strokeLinejoin="round" />
            <path d="M128 90 L136 98" fill="none" stroke="#FFE2A8" strokeWidth="1.2" strokeOpacity="0.7" />
            {/* subsurface cavity */}
            <ellipse cx="119" cy="116" rx="13" ry="9.5" fill="#EBA43B" opacity="0.85" />
            <ellipse cx="119" cy="116" rx="18" ry="13.5" fill="#EBA43B" opacity="0.22" />
            <ellipse cx="115" cy="113" rx="4.5" ry="2.8" fill="#FFE2A8" opacity="0.65" />
          </g>
        )}

        {cls === 'Surface Spalling' && (
          <g>
            <path d="M118 44 L128 44 L134 52 L130 60 L138 68 L128 72 L118 66 L112 58 L116 50 Z" fill="#EA514A" opacity="0.9" />
            <path d="M126 56 L132 60 L128 64" fill="none" stroke="#FFD7D0" strokeWidth="1.2" />
            <path d="M96 46 L106 46 L110 54 L103 62 L95 56 Z" fill="#EA514A" opacity="0.55" />
            {/* detached chips */}
            <path d="M152 34 l6 3 l-2 6 l-7 -1 Z" fill="#EA514A" opacity="0.85" />
            <path d="M166 46 l5 2 l-2 5 l-6 -1 Z" fill="#F08A84" opacity="0.7" />
            <path d="M142 24 l4 2 l-1 4 l-5 -1 Z" fill="#EA514A" opacity="0.6" />
          </g>
        )}

        {cls === 'Healthy Rail' && (
          <g>
            <path d="M104 48 H136" stroke="#20C982" strokeWidth="2.4" strokeLinecap="round" />
            <path d="M110 56 H130" stroke="#91D9B2" strokeWidth="1.4" strokeLinecap="round" opacity="0.6" />
          </g>
        )}
      </g>

      {/* class overlays above rail body */}
      {cls === 'Normal Weld' && (
        <g>
          <path d="M78 30 q6 -8 12 0 M98 26 q6 -8 12 0 M118 24 q6 -8 12 0" fill="none" stroke="#C6AD78" strokeWidth="1.6" strokeLinecap="round" opacity="0.8" />
        </g>
      )}
      {cls === 'Subsurface Void' && (
        <g>
          <circle cx="119" cy="116" r="26" fill="none" stroke="#EBA43B" strokeWidth="1.3" strokeDasharray="4 4" opacity="0.85" />
          <path d="M148 88 q10 -10 18 0 M156 76 q8 -8 14 0" fill="none" stroke="#EBA43B" strokeWidth="1.5" strokeLinecap="round" opacity="0.75" />
        </g>
      )}
      {cls === 'Surface Spalling' && (
        <g>
          <circle cx="128" cy="56" r="30" fill="none" stroke="#EA514A" strokeWidth="1.3" strokeDasharray="4 4" opacity="0.85" />
          <path d="M160 76 q10 4 14 14 M168 64 q10 4 14 14" fill="none" stroke="#C6AD78" strokeWidth="1.5" strokeLinecap="round" opacity="0.7" />
        </g>
      )}
      {cls === 'Healthy Rail' && (
        <g>
          <circle cx="120" cy="70" r="30" fill="none" stroke="#20C982" strokeWidth="1.3" strokeDasharray="4 4" opacity="0.8" />
          <path d="M110 70 l7 7 l14 -15" fill="none" stroke="#42E6A0" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}

      {/* moving scan line */}
      <motion.line
        x1="70"
        x2="176"
        stroke="#42E6A0"
        strokeWidth="1.6"
        strokeOpacity="0.75"
        initial={{ y1: 44, y2: 56 }}
        animate={reduced ? { y1: 110, y2: 122 } : scanAnimate}
        transition={reduced ? { duration: 0 } : { duration: 4.2, repeat: Infinity, ease: 'easeInOut' }}
      />

      {/* corner brackets + caption */}
      <g stroke="#C6AD78" strokeOpacity="0.7" strokeWidth="1.4" fill="none">
        <path d="M18 30 V18 H30" />
        <path d="M210 18 H222 V30" />
        <path d="M18 170 V182 H30" />
        <path d="M210 182 H222 V170" />
      </g>
      {!compact && (
        <g fontFamily="ui-monospace, Menlo, monospace">
          <text x="24" y="194" fontSize="8" fill="#A0AAA1">
            ILLUSTRATIVE RAIL CROSS-SECTION · NOT TO SCALE
          </text>
          <text x="222" y="194" fontSize="8" fill={tint} textAnchor="end" fontWeight={600}>
            {cls.toUpperCase()}
          </text>
        </g>
      )}
    </svg>
  );
}

export const CUTAWAY_TINT = CLASS_TINT;
