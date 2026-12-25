interface LogoProps {
  compact?: boolean;
  size?: number;
}

export function LogoMark({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true" className="shrink-0">
      <rect x="2" y="2" width="44" height="44" rx="11" fill="#0D1B13" stroke="rgba(145,217,178,0.28)" />
      <path d="M19 40 L22.5 11" stroke="url(#tsRail)" strokeWidth="4" strokeLinecap="round" />
      <path d="M29 40 L25.5 11" stroke="url(#tsRail)" strokeWidth="4" strokeLinecap="round" />
      <path d="M15.5 33 H32.5 M17 27 H31 M18.5 21.5 H29.5 M20 16.5 H28" stroke="#C6AD78" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M17 38.5 H31" stroke="#C6AD78" strokeWidth="2.4" strokeLinecap="round" opacity="0.65" />
      <defs>
        <linearGradient id="tsRail" x1="24" y1="11" x2="24" y2="40" gradientUnits="userSpaceOnUse">
          <stop stopColor="#42E6A0" />
          <stop offset="1" stopColor="#19B879" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export function Logo({ compact = false, size = 32 }: LogoProps) {
  return (
    <div className="flex items-center gap-2.5">
      <LogoMark size={size} />
      <div className="leading-none">
        <div className="font-display text-[15px] font-semibold tracking-[0.16em] text-ivory">
          TRACK<span className="text-emerald-bright">SENSE</span>
        </div>
        {!compact && <div className="mt-1 text-[10px] font-medium tracking-[0.08em] text-muted">Team INNOVNEXA</div>}
      </div>
    </div>
  );
}
