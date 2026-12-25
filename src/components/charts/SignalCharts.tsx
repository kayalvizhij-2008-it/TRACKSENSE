import { useEffect, useMemo, useRef } from 'react';

/* ------------------------------------------------------------------ */
/* WaveformChart — detailed SVG waveform with grid, axes and ROI bands */
/* ------------------------------------------------------------------ */

export interface RoiBand {
  label: string;
  from: number;
  to: number;
}

interface WaveformChartProps {
  values: number[];
  color?: string;
  xMin?: number;
  xMax?: number;
  xUnit?: string;
  yLabel?: string;
  roi?: RoiBand[];
  height?: number;
  symmetric?: boolean;
  ariaLabel?: string;
}

export function WaveformChart({
  values,
  color = '#42E6A0',
  xMin = 0,
  xMax = 1,
  xUnit = '',
  yLabel = 'Amplitude (a.u.)',
  roi = [],
  height = 210,
  symmetric = true,
  ariaLabel = 'Synthetic waveform',
}: WaveformChartProps) {
  const W = 680;
  const H = height;
  const padL = 44;
  const padR = 12;
  const padT = 22;
  const padB = 28;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const n = values.length;

  const { vMin, vMax } = useMemo(() => {
    if (n === 0) return { vMin: -1, vMax: 1 };
    if (symmetric) {
      const m = Math.max(0.5, ...values.map((v) => Math.abs(v))) * 1.1;
      return { vMin: -m, vMax: m };
    }
    const max = Math.max(1e-6, ...values) * 1.1;
    return { vMin: 0, vMax: max };
  }, [values, symmetric, n]);

  const xAt = (i: number) => padL + (n <= 1 ? 0 : i / (n - 1)) * plotW;
  const yAt = (v: number) => padT + (1 - (v - vMin) / (vMax - vMin)) * plotH;

  const linePath = useMemo(() => {
    if (n === 0) return '';
    let d = '';
    for (let i = 0; i < n; i++) {
      d += `${i === 0 ? 'M' : 'L'}${xAt(i).toFixed(2)},${yAt(values[i]).toFixed(2)}`;
    }
    return d;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [values, vMin, vMax, height]);

  const areaPath = useMemo(() => {
    if (n === 0) return '';
    return `${linePath}L${xAt(n - 1).toFixed(2)},${yAt(symmetric ? 0 : vMin).toFixed(2)}L${xAt(0).toFixed(2)},${yAt(symmetric ? 0 : vMin).toFixed(2)}Z`;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [linePath, symmetric, vMin, vMax]);

  if (n === 0) return null;

  const yTicks = 4;
  const xTicks = 5;
  const gradId = `grad-${color.replace('#', '')}-${height}`;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={ariaLabel}>
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.22" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* plot background */}
      <rect x={padL} y={padT} width={plotW} height={plotH} rx="6" fill="#07100b" stroke="rgba(145,217,178,0.12)" />

      {/* horizontal grid + y labels */}
      {Array.from({ length: yTicks + 1 }, (_, k) => {
        const v = vMin + ((vMax - vMin) * k) / yTicks;
        const y = yAt(v);
        return (
          <g key={`y${k}`}>
            <line x1={padL} x2={padL + plotW} y1={y} y2={y} stroke="rgba(145,217,178,0.1)" strokeWidth="1" />
            <text x={padL - 7} y={y + 3} textAnchor="end" fontSize="9" fill="#A0AAA1" fontFamily="ui-monospace, Menlo, monospace">
              {v.toFixed(1)}
            </text>
          </g>
        );
      })}

      {/* vertical grid + x labels */}
      {Array.from({ length: xTicks + 1 }, (_, k) => {
        const x = padL + (plotW * k) / xTicks;
        const xv = xMin + ((xMax - xMin) * k) / xTicks;
        return (
          <g key={`x${k}`}>
            <line x1={x} x2={x} y1={padT} y2={padT + plotH} stroke="rgba(145,217,178,0.07)" strokeWidth="1" />
            <text x={x} y={padT + plotH + 16} textAnchor="middle" fontSize="9" fill="#A0AAA1" fontFamily="ui-monospace, Menlo, monospace">
              {xv.toFixed(2)}
            </text>
          </g>
        );
      })}

      {/* zero baseline */}
      {symmetric && (
        <line x1={padL} x2={padL + plotW} y1={yAt(0)} y2={yAt(0)} stroke="rgba(198,173,120,0.35)" strokeWidth="1" strokeDasharray="3 4" />
      )}

      {/* ROI bands */}
      {roi.map((r, i) => {
        const from = Math.max(0, Math.min(n - 1, r.from));
        const to = Math.max(0, Math.min(n - 1, r.to));
        const x1 = xAt(Math.min(from, to));
        const x2 = xAt(Math.max(from, to));
        return (
          <g key={`${r.label}-${i}`}>
            <rect x={x1} y={padT} width={Math.max(2, x2 - x1)} height={plotH} fill="rgba(198,173,120,0.08)" />
            <line x1={x1} x2={x1} y1={padT} y2={padT + plotH} stroke="rgba(198,173,120,0.55)" strokeDasharray="3 3" strokeWidth="1" />
            <line x1={x2} x2={x2} y1={padT} y2={padT + plotH} stroke="rgba(198,173,120,0.55)" strokeDasharray="3 3" strokeWidth="1" />
            <text x={(x1 + x2) / 2} y={padT - 7} textAnchor="middle" fontSize="9" fill="#C6AD78" fontWeight={600}>
              {r.label}
            </text>
          </g>
        );
      })}

      <path d={areaPath} fill={`url(#${gradId})`} />
      <path d={linePath} fill="none" stroke={color} strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round" style={{ filter: `drop-shadow(0 0 4px ${color}66)` }} />

      {/* axis captions */}
      <text x={padL - 34} y={padT + plotH / 2} fontSize="9" fill="#A0AAA1" transform={`rotate(-90 ${padL - 34} ${padT + plotH / 2})`} textAnchor="middle">
        {yLabel}
      </text>
      <text x={padL + plotW} y={H - 4} fontSize="9" fill="#A0AAA1" textAnchor="end">
        {xUnit}
      </text>
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Scalogram — canvas heatmap                                          */
/* ------------------------------------------------------------------ */

function buildLut(): string[] {
  const stops: [number, [number, number, number]][] = [
    [0, [6, 16, 11]],
    [0.22, [13, 58, 39]],
    [0.46, [25, 184, 121]],
    [0.7, [66, 230, 160]],
    [0.88, [198, 173, 120]],
    [1, [246, 228, 184]],
  ];
  const lut: string[] = [];
  for (let i = 0; i < 96; i++) {
    const t = i / 95;
    let a = stops[0];
    let b = stops[stops.length - 1];
    for (let s = 0; s < stops.length - 1; s++) {
      if (t >= stops[s][0] && t <= stops[s + 1][0]) {
        a = stops[s];
        b = stops[s + 1];
        break;
      }
    }
    const f = (t - a[0]) / Math.max(1e-6, b[0] - a[0]);
    const r = Math.round(a[1][0] + (b[1][0] - a[1][0]) * f);
    const g = Math.round(a[1][1] + (b[1][1] - a[1][1]) * f);
    const bl = Math.round(a[1][2] + (b[1][2] - a[1][2]) * f);
    lut.push(`rgb(${r},${g},${bl})`);
  }
  return lut;
}

const LUT = buildLut();

export function Scalogram({ rows, height = 200, ariaLabel = 'Synthetic wavelet scalogram' }: { rows: number[][]; height?: number; ariaLabel?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const scales = rows.length;
    const cols = rows[0]?.length ?? 0;
    if (!scales || !cols) return;
    const cellW = 4;
    const cellH = 8;
    canvas.width = cols * cellW;
    canvas.height = scales * cellH;
    for (let s = 0; s < scales; s++) {
      for (let c = 0; c < cols; c++) {
        const v = Math.max(0, Math.min(1, rows[s][c]));
        ctx.fillStyle = LUT[Math.round(v * 95)];
        ctx.fillRect(c * cellW, (scales - 1 - s) * cellH, cellW, cellH);
      }
    }
  }, [rows]);

  return (
    <div className="relative overflow-hidden rounded-lg border border-[#91d9b2]/12">
      <canvas ref={ref} className="block w-full" style={{ height }} role="img" aria-label={ariaLabel} />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-between bg-gradient-to-t from-[#050a07]/85 to-transparent px-2 pb-1 pt-5 font-mono text-[9px] text-muted">
        <span>0 µs</span>
        <span>time →</span>
        <span>40 µs</span>
      </div>
      <div className="pointer-events-none absolute left-2 top-1.5 font-mono text-[9px] text-muted">high scale ↑</div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* MiniSignal — compact sparkline                                      */
/* ------------------------------------------------------------------ */

export function MiniSignal({
  values,
  color = '#42E6A0',
  height = 44,
  width = 180,
  ariaLabel = 'Synthetic signal preview',
}: {
  values: number[];
  color?: string;
  height?: number;
  width?: number;
  ariaLabel?: string;
}) {
  const path = useMemo(() => {
    if (values.length === 0) return '';
    const max = Math.max(0.2, ...values.map((v) => Math.abs(v)));
    let d = '';
    for (let i = 0; i < values.length; i++) {
      const x = (i / (values.length - 1)) * width;
      const y = height / 2 - (values[i] / max) * (height * 0.42);
      d += `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
    }
    return d;
  }, [values, width, height]);

  if (!values.length) return null;
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="h-auto w-full" role="img" aria-label={ariaLabel}>
      <rect x="0" y="0" width={width} height={height} rx="6" fill="#060e0a" stroke="rgba(145,217,178,0.12)" />
      <line x1="0" x2={width} y1={height / 2} y2={height / 2} stroke="rgba(198,173,120,0.25)" strokeDasharray="2 3" />
      <path d={path} fill="none" stroke={color} strokeWidth="1.3" strokeLinejoin="round" />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Donut — condition / risk distribution ring                          */
/* ------------------------------------------------------------------ */

export interface DonutSegment {
  value: number;
  color: string;
  label: string;
}

export function Donut({
  segments,
  size = 132,
  thickness = 11,
  centerValue,
  centerLabel,
}: {
  segments: DonutSegment[];
  size?: number;
  thickness?: number;
  centerValue: string;
  centerLabel: string;
}) {
  const total = Math.max(0.0001, segments.reduce((a, s) => a + s.value, 0));
  const r = (size - thickness) / 2;
  const c = 2 * Math.PI * r;
  let offset = 0;
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`${centerLabel}: ${centerValue}`}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(145,217,178,0.1)" strokeWidth={thickness} />
        {segments.map((s, i) => {
          const len = (s.value / total) * c;
          const el = (
            <circle
              key={i}
              cx={size / 2}
              cy={size / 2}
              r={r}
              fill="none"
              stroke={s.color}
              strokeWidth={thickness}
              strokeDasharray={`${Math.max(0, len - 2)} ${c - Math.max(0, len - 2)}`}
              strokeDashoffset={-offset}
              strokeLinecap="butt"
              transform={`rotate(-90 ${size / 2} ${size / 2})`}
            />
          );
          offset += len;
          return el;
        })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="num font-display text-xl font-semibold leading-none text-ivory">{centerValue}</span>
        <span className="mt-1 text-[10px] uppercase tracking-[0.14em] text-muted">{centerLabel}</span>
      </div>
    </div>
  );
}
