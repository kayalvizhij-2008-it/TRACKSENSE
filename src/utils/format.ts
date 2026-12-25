import { PRIORITY_LABELS, SEVERITY_COLORS, CLASS_COLORS } from '../data/demoRailway';
import type { Priority, Severity, DefectClass } from '../types';

export function pct(v: number, digits = 0): string {
  return `${(v * 100).toFixed(digits)}%`;
}

export function num(v: number, digits = 1): string {
  return v.toFixed(digits);
}

export function severityColor(s: Severity | string): string {
  return SEVERITY_COLORS[s] ?? '#91D9B2';
}

export function classColor(c: DefectClass | string): string {
  return CLASS_COLORS[c] ?? '#91D9B2';
}

export function priorityLabel(p: Priority | string): string {
  return PRIORITY_LABELS[p] ?? String(p);
}

export function priorityColor(p: Priority | string): string {
  if (p === 'P1') return '#EA514A';
  if (p === 'P2') return '#EBA43B';
  return '#20C982';
}

export function classToHex(c: string): string {
  return CLASS_COLORS[c] ?? '#20C982';
}

/** Hex colour → "r, g, b" string for rgba() composition. */
export function hexToRgb(hex: string): string {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  const n = parseInt(full, 16);
  return `${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}`;
}

export function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function smoothstep(t: number): number {
  const x = clamp(t, 0, 1);
  return x * x * (3 - 2 * x);
}
