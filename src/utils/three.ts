import * as THREE from 'three';
import { GAUGE_M, getTrackFrame } from '../data/demoRailway';

/** Profile point: [lateral offset in metres (positive = right of centre), height in metres]. */
export type ProfilePoint = [number, number];

export interface SweepOptions {
  closedProfile?: boolean;
  uStart?: number;
  uEnd?: number;
  yOffset?: number;
  uvAlong?: number;
  uvAcross?: number;
}

/**
 * Sweeps a 2D cross-section profile along the shared track spline.
 * Used for rails, ballast, cable trough and risk overlay ribbons.
 */
export function sweepAlongTrack(
  profile: ProfilePoint[],
  segments: number,
  opts: SweepOptions = {},
): THREE.BufferGeometry {
  const { closedProfile = true, uStart = 0, uEnd = 1, yOffset = 0, uvAlong = 1, uvAcross = 1 } = opts;
  const rows = segments + 1;
  const cols = profile.length;
  const positions = new Float32Array(rows * cols * 3);
  const uvs = new Float32Array(rows * cols * 2);
  const indices: number[] = [];
  const frame = getTrackFrame(0);

  for (let i = 0; i < rows; i++) {
    const u = uStart + ((uEnd - uStart) * i) / segments;
    getTrackFrame(u, frame);
    for (let j = 0; j < cols; j++) {
      const [px, py] = profile[j];
      const idx = i * cols + j;
      positions[idx * 3] = frame.position.x + frame.right.x * px;
      positions[idx * 3 + 1] = yOffset + py;
      positions[idx * 3 + 2] = frame.position.z + frame.right.z * px;
      uvs[idx * 2] = (i / segments) * uvAlong;
      uvs[idx * 2 + 1] = (j / Math.max(1, cols - (closedProfile ? 1 : 1))) * uvAcross;
    }
  }

  const jMax = closedProfile ? cols : cols - 1;
  for (let i = 0; i < segments; i++) {
    for (let j = 0; j < jMax; j++) {
      const a = i * cols + j;
      const b = i * cols + ((j + 1) % cols);
      const c = (i + 1) * cols + j;
      const d = (i + 1) * cols + ((j + 1) % cols);
      indices.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}

/** Simplified 60 kg/m style rail cross-section (metres). */
export const RAIL_PROFILE: ProfilePoint[] = [
  [-0.075, 0.0],
  [0.075, 0.0],
  [0.075, 0.022],
  [0.018, 0.04],
  [0.018, 0.112],
  [0.038, 0.128],
  [0.038, 0.158],
  [0.026, 0.172],
  [-0.026, 0.172],
  [-0.038, 0.158],
  [-0.038, 0.128],
  [-0.018, 0.112],
  [-0.018, 0.04],
  [-0.075, 0.022],
];

export const RAIL_BASE_Y = 0.22;

/** Builds left/right rail geometry, each offset from the centreline. */
export function buildRailGeometry(side: 'left' | 'right'): THREE.BufferGeometry {
  const lateral = (GAUGE_M / 2) * (side === 'left' ? 1 : -1);
  const shifted = RAIL_PROFILE.map(([x, y]) => [x + lateral, y] as ProfilePoint);
  return sweepAlongTrack(shifted, 520, { yOffset: RAIL_BASE_Y, uvAlong: 220 });
}

/** Ballast bed cross-section (open strip with shoulders). */
export const BALLAST_PROFILE: ProfilePoint[] = [
  [-2.55, -0.4],
  [-2.05, -0.04],
  [-1.55, 0.06],
  [0, 0.075],
  [1.55, 0.06],
  [2.05, -0.04],
  [2.55, -0.4],
];

export function makeBallastTexture(): THREE.CanvasTexture {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#1c221d';
  ctx.fillRect(0, 0, size, size);
  let seed = 1234567;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const palette = ['#2a322b', '#343d35', '#222923', '#3d473e', '#2f3a31', '#1a201b', '#4a544b'];
  for (let i = 0; i < 460; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 1.4 + rand() * 3.4;
    ctx.fillStyle = palette[Math.floor(rand() * palette.length)];
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * (0.55 + rand() * 0.4), rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  // subtle dark gaps
  for (let i = 0; i < 90; i++) {
    ctx.fillStyle = 'rgba(4,8,6,0.35)';
    ctx.beginPath();
    ctx.arc(rand() * size, rand() * size, 1 + rand() * 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export function makeRadialTexture(inner = 'rgba(255,255,255,1)', mid = 'rgba(255,255,255,0.35)', size = 128): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, inner);
  g.addColorStop(0.35, mid);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Text plate texture with transparent background (for livery and sign plates). */
export function makeTextTexture(
  text: string,
  opts: { width?: number; height?: number; color?: string; bg?: string; font?: string; letterSpacing?: number; border?: string; sub?: string } = {},
): THREE.CanvasTexture {
  const { width = 512, height = 128, color = '#F3F3EA', bg = 'rgba(0,0,0,0)', font = '600 58px Sora, Inter, Arial, sans-serif', sub } = opts;
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, width, height);
  if (bg !== 'rgba(0,0,0,0)') {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);
  }
  if (opts.border) {
    ctx.strokeStyle = opts.border;
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, width - 8, height - 8);
  }
  ctx.fillStyle = color;
  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.textBaseline = sub ? 'middle' : 'middle';
  ctx.fillText(text, width / 2, sub ? height * 0.4 : height / 2);
  if (sub) {
    ctx.font = '500 24px Inter, Arial, sans-serif';
    ctx.fillStyle = 'rgba(160,170,161,0.95)';
    ctx.fillText(sub, width / 2, height * 0.74);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/** Soft-edged scan beam gradient. */
export function makeBeamTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const g = ctx.createLinearGradient(0, 0, 0, 128);
  g.addColorStop(0, 'rgba(66,230,160,0)');
  g.addColorStop(0.55, 'rgba(66,230,160,0.28)');
  g.addColorStop(1, 'rgba(66,230,160,0.75)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, c.width, c.height);
  const gx = ctx.createLinearGradient(0, 0, 64, 0);
  gx.addColorStop(0, 'rgba(0,0,0,1)');
  gx.addColorStop(0.2, 'rgba(0,0,0,0)');
  gx.addColorStop(0.8, 'rgba(0,0,0,0)');
  gx.addColorStop(1, 'rgba(0,0,0,1)');
  ctx.globalCompositeOperation = 'destination-out';
  ctx.fillStyle = gx;
  ctx.fillRect(0, 0, 64, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Draws a compact synthetic A-scan trace on a canvas texture. */
export function makeWaveformTexture(values: number[], color = '#42E6A0', pixelWidth = 512, pixelHeight = 160): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = pixelWidth;
  c.height = pixelHeight;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = 'rgba(6,14,10,0.92)';
  ctx.fillRect(0, 0, pixelWidth, pixelHeight);
  ctx.strokeStyle = 'rgba(145,217,178,0.14)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= pixelWidth; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x + 0.5, 0);
    ctx.lineTo(x + 0.5, pixelHeight);
    ctx.stroke();
  }
  for (let y = 0; y <= pixelHeight; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(pixelWidth, y + 0.5);
    ctx.stroke();
  }
  const mid = pixelHeight / 2;
  ctx.strokeStyle = 'rgba(198,173,120,0.5)';
  ctx.beginPath();
  ctx.moveTo(0, mid);
  ctx.lineTo(pixelWidth, mid);
  ctx.stroke();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.shadowColor = color;
  ctx.shadowBlur = 8;
  ctx.beginPath();
  const n = values.length;
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1)) * pixelWidth;
    const y = mid - Math.max(-1, Math.min(1, values[i])) * (pixelHeight * 0.42);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(243,243,234,0.86)';
  ctx.font = '600 16px ui-monospace, Menlo, monospace';
  ctx.fillText('UT A-SCAN · SYNTHETIC', 12, 22);
  ctx.fillStyle = 'rgba(145,217,178,0.8)';
  ctx.font = '500 13px ui-monospace, Menlo, monospace';
  ctx.fillText('ILLUSTRATIVE WAVEFORM', 12, pixelHeight - 12);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}
