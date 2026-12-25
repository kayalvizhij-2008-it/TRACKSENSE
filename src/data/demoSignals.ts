import type { SignalDataset, InspectionEvent } from '../types';
import { SYNTHETIC_INSPECTION_EVENTS } from './demoDefects';

/**
 * Synthetic signal generator.
 * Produces realistic-looking demonstration waveforms for the UI.
 * These are NOT measured data and NOT output of a trained model.
 */

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function gauss(rand: () => number): number {
  const u = Math.max(1e-9, rand());
  const v = rand();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

function fft(re: number[], im: number[]): void {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      [re[i], re[j]] = [re[j], re[i]];
      [im[i], im[j]] = [im[j], im[i]];
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (-2 * Math.PI) / len;
    const wRe = Math.cos(ang);
    const wIm = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let curRe = 1;
      let curIm = 0;
      for (let k = 0; k < len / 2; k++) {
        const uRe = re[i + k];
        const uIm = im[i + k];
        const vRe = re[i + k + len / 2] * curRe - im[i + k + len / 2] * curIm;
        const vIm = re[i + k + len / 2] * curIm + im[i + k + len / 2] * curRe;
        re[i + k] = uRe + vRe;
        im[i + k] = uIm + vIm;
        re[i + k + len / 2] = uRe - vRe;
        im[i + k + len / 2] = uIm - vIm;
        const nextRe = curRe * wRe - curIm * wIm;
        curIm = curRe * wIm + curIm * wRe;
        curRe = nextRe;
      }
    }
  }
}

function tone(t: number, center: number, freq: number, width: number, amp: number): number {
  const d = t - center;
  return amp * Math.exp(-(d * d) / (2 * width * width)) * Math.cos(2 * Math.PI * freq * d);
}

const UT_N = 512;
const TIME_MAX_US = 40;
const SAMPLE_RATE_MHZ = 20;
const MFL_N = 384;
const MFL_POS_MAX_M = 2.0;
const SCALE_COUNT = 18;
const SCALE_COLS = 96;

interface EchoSpec {
  center: number;
  amp: number;
  width: number;
  freq: number;
}

function buildUtSignal(defectClass: InspectionEvent['defectClass'], severity: InspectionEvent['severity'], seed: number) {
  const rand = mulberry32(seed);
  const timeAxis = Array.from({ length: UT_N }, (_, i) => (i / (UT_N - 1)) * TIME_MAX_US);
  const raw: number[] = [];
  const echo: EchoSpec | null =
    defectClass === 'Subsurface Void'
      ? { center: severity === 'Critical' ? 0.47 : 0.4, amp: severity === 'Critical' ? 0.62 : 0.42, width: 0.028, freq: 13 }
      : defectClass === 'Normal Weld'
        ? { center: 0.66, amp: 0.13, width: 0.03, freq: 11 }
        : defectClass === 'Surface Spalling'
          ? { center: 0.12, amp: 0.2, width: 0.016, freq: 19 }
          : null;
  const backwallAmp = defectClass === 'Subsurface Void' ? (severity === 'Critical' ? 0.34 : 0.46) : 0.62;
  const backwallCenter = 0.82;

  for (let i = 0; i < UT_N; i++) {
    const t = i / (UT_N - 1);
    let v = gauss(rand) * 0.055;
    // main bang / initial pulse
    v += tone(t, 0.035, 16, 0.018, 1.0);
    v += tone(t, 0.06, 9, 0.03, 0.18);
    if (echo) v += tone(t, echo.center, echo.freq, echo.width, echo.amp);
    if (defectClass === 'Subsurface Void') {
      // mode-converted secondary echo
      v += tone(t, echo!.center + 0.06, echo!.freq * 0.72, echo!.width * 1.3, echo!.amp * 0.32);
    }
    v += tone(t, backwallCenter, 12, 0.026, backwallAmp);
    v += tone(t, 0.955, 7, 0.04, 0.08);
    raw.push(v);
  }

  // Denoise: 7-tap moving average + soft baseline gate, then normalise.
  const processed = raw.map((_, i) => {
    let sum = 0;
    let w = 0;
    for (let k = -3; k <= 3; k++) {
      const idx = i + k;
      if (idx >= 0 && idx < UT_N) {
        const weight = 4 - Math.abs(k);
        sum += raw[idx] * weight;
        w += weight;
      }
    }
    return sum / w;
  });
  const gate = 0.018;
  const gated = processed.map((v) => (Math.abs(v) < gate ? v * 0.25 : v));
  const peak = Math.max(...gated.map((v) => Math.abs(v)));
  const norm = gated.map((v) => v / peak);

  const roi: SignalDataset['roi'] = [
    { label: 'Initial pulse', from: 0.02, to: 0.08 },
    ...(echo ? [{ label: defectClass === 'Healthy Rail' ? 'ROI' : 'Indication echo', from: echo.center - 0.045, to: echo.center + 0.045 }] : []),
    { label: 'Back-wall echo', from: backwallCenter - 0.05, to: backwallCenter + 0.05 },
  ];

  return {
    timeAxis,
    raw,
    processed: norm,
    roi,
    echo: echo ? { ...echo, normalizedAmp: norm[Math.round(echo.center * (UT_N - 1))] } : null,
  };
}

function buildSpectrum(processed: number[]) {
  const N = 256;
  const re = new Array<number>(N).fill(0);
  const im = new Array<number>(N).fill(0);
  for (let i = 0; i < N; i++) {
    const w = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (N - 1));
    re[i] = (processed[i] ?? 0) * w;
  }
  fft(re, im);
  const half = N / 2;
  const freq = Array.from({ length: half }, (_, k) => (k * SAMPLE_RATE_MHZ) / N);
  const mag = Array.from({ length: half }, (_, k) => Math.sqrt(re[k] * re[k] + im[k] * im[k]));
  const max = Math.max(...mag, 1e-6);
  return { freq, mag: mag.map((m) => m / max) };
}

function buildScalogram(processed: number[]) {
  const rows: number[][] = [];
  const step = Math.floor(UT_N / SCALE_COLS);
  const ds = Array.from({ length: SCALE_COLS }, (_, i) => processed[i * step] ?? 0);
  for (let s = 0; s < SCALE_COUNT; s++) {
    const scale = 1.2 + s * 1.35;
    const row: number[] = [];
    for (let c = 0; c < SCALE_COLS; c++) {
      let acc = 0;
      const span = Math.ceil(scale * 2.2);
      for (let k = -span; k <= span; k++) {
        const idx = Math.min(SCALE_COLS - 1, Math.max(0, c + k));
        const x = k / scale;
        const wavelet = (1 - x * x) * Math.exp(-0.5 * x * x);
        acc += ds[idx] * wavelet;
      }
      row.push(acc / Math.sqrt(scale));
    }
    rows.push(row);
  }
  const flatAbs = rows.flat().map((v) => Math.abs(v));
  const max = Math.max(...flatAbs, 1e-6);
  return rows.map((r) => r.map((v) => Math.min(1, Math.abs(v) / max)));
}

function buildMflSignal(defectClass: InspectionEvent['defectClass'], severity: InspectionEvent['severity'], seed: number) {
  const rand = mulberry32(seed + 77);
  const out: number[] = [];
  const anomalyCenter = 0.52;
  const width = defectClass === 'Surface Spalling' ? (severity === 'High' ? 0.09 : 0.06) : 0.03;
  const amp = defectClass === 'Surface Spalling' ? (severity === 'High' ? 0.62 : 0.36) : defectClass === 'Normal Weld' ? 0.09 : 0.015;
  for (let i = 0; i < MFL_N; i++) {
    const x = (i / (MFL_N - 1)) * MFL_POS_MAX_M;
    const t = i / (MFL_N - 1);
    // gentle lift-off drift + axial background field
    let v = 0.09 * Math.sin(2 * Math.PI * x * 1.6 + 0.4) + 0.035 * Math.sin(2 * Math.PI * x * 5.2);
    v += gauss(rand) * 0.012;
    const d = t - anomalyCenter;
    // leakage anomalies are bipolar (positive + negative lobe); weld gives a narrow double ripple
    if (defectClass === 'Surface Spalling') {
      v += amp * Math.exp(-(d * d) / (2 * width * width));
      v -= amp * 0.72 * Math.exp(-((d - width * 1.25) ** 2) / (2 * width * width * 0.8));
      v -= amp * 0.28 * Math.exp(-((d + width) ** 2) / (2 * width * width * 0.6));
    } else if (defectClass === 'Normal Weld') {
      v += amp * Math.exp(-(d * d) / (2 * width * width)) - amp * 0.8 * Math.exp(-((d - 0.025) ** 2) / (2 * 0.012 * 0.012));
    } else {
      v += Math.exp(-(d * d) / (2 * 0.04 * 0.04)) * 0.018;
    }
    out.push(v);
  }
  const peak = Math.max(...out.map((v) => Math.abs(v)), 0.2);
  return out.map((v) => v / (peak * 1.08));
}

export function buildSignalDataset(event: InspectionEvent, index: number): SignalDataset {
  const seed = 1337 + index * 97;
  const ut = buildUtSignal(event.defectClass, event.severity, seed);
  const spectrum = buildSpectrum(ut.processed);
  const scalogram = buildScalogram(ut.processed);
  const mfl = buildMflSignal(event.defectClass, event.severity, seed);

  return {
    id: `SIG-${event.id}`,
    defectId: event.id,
    modality: event.modality,
    label: `${event.id} · ${event.chainageLabel} · ${event.railSide}`,
    sampleRateMHz: SAMPLE_RATE_MHZ,
    raw: ut.raw,
    processed: ut.processed,
    fftFreqMHz: spectrum.freq,
    fftMagnitude: spectrum.mag,
    scalogram,
    mfl,
    timeAxis: ut.timeAxis,
    timeUnit: 'µs',
    roi: ut.roi.map((r) => ({
      label: r.label,
      from: Math.round(r.from * (UT_N - 1)),
      to: Math.round(r.to * (UT_N - 1)),
    })),
    provenance: `Synthetic ${event.modality} demonstration signal for ${event.id}. Generated locally in the browser; illustrative only.`,
  };
}

export const SYNTHETIC_SIGNALS: SignalDataset[] = SYNTHETIC_INSPECTION_EVENTS.map((e, i) =>
  buildSignalDataset(e, i),
);

export const MFL_POS_MAX = MFL_POS_MAX_M;
export const UT_TIME_MAX = TIME_MAX_US;
