import * as THREE from 'three';

/**
 * Shared railway corridor spline.
 * 1 world unit = 1 metre. Standard gauge (1.435 m) is a simulation assumption.
 * The corridor is a closed loop of 3.2 km so the train can run continuously.
 */
export const GAUGE_M = 1.435;
export const GAUGE_LABEL = '1.435 m standard gauge (simulation assumption)';
export const CORRIDOR_LENGTH_M = 3200;

const LOOP_POINTS: [number, number][] = [
  [430, -500],
  [418, -190],
  [300, 90],
  [60, 250],
  [-210, 210],
  [-385, 20],
  [-420, -280],
  [-278, -540],
  [40, -690],
  [300, -668],
];

const points = LOOP_POINTS.map(([x, z]) => new THREE.Vector3(x, 0, z));

export const trackCurve = new THREE.CatmullRomCurve3(points, true, 'centripetal', 0.5);
/** Physical spline length (metres). */
export const TRACK_LENGTH_M = trackCurve.getLength();

export function mod1(u: number): number {
  return ((u % 1) + 1) % 1;
}

export function chainageFromU(u: number): number {
  return mod1(u) * CORRIDOR_LENGTH_M;
}

export function uFromChainage(m: number): number {
  return mod1(m / CORRIDOR_LENGTH_M);
}

export function formatChainage(m: number): string {
  const safe = Math.max(0, m % CORRIDOR_LENGTH_M);
  const km = Math.floor(safe / 1000);
  const rem = Math.floor(safe % 1000);
  return `KM ${km}+${String(rem).padStart(3, '0')}`;
}

const _up = new THREE.Vector3(0, 1, 0);
const _t = new THREE.Vector3();

export interface TrackFrame {
  position: THREE.Vector3;
  tangent: THREE.Vector3;
  right: THREE.Vector3;
  yaw: number;
}

/** Sample position, tangent and right vector at normalised arc-length u. */
export function getTrackFrame(u: number, target?: TrackFrame): TrackFrame {
  const uu = mod1(u);
  const frame: TrackFrame = target ?? {
    position: new THREE.Vector3(),
    tangent: new THREE.Vector3(),
    right: new THREE.Vector3(),
    yaw: 0,
  };
  trackCurve.getPointAt(uu, frame.position);
  trackCurve.getTangentAt(uu, frame.tangent).normalize();
  frame.right.crossVectors(frame.tangent, _up).normalize();
  frame.yaw = Math.atan2(frame.tangent.x, frame.tangent.z);
  return frame;
}

/** World position of a point on the railhead for a given side offset. */
export function railPointAt(u: number, side: 'LEFT RAIL' | 'RIGHT RAIL', y = 0.4): THREE.Vector3 {
  const f = getTrackFrame(u);
  const lateral = (GAUGE_M / 2) * (side === 'LEFT RAIL' ? 1 : -1);
  return f.position.clone().addScaledVector(f.right, lateral).setY(y);
}

export const SEVERITY_COLORS: Record<string, string> = {
  None: '#20C982',
  Low: '#C6AD78',
  Moderate: '#EBA43B',
  High: '#EBA43B',
  Critical: '#EA514A',
};

export const CLASS_COLORS: Record<string, string> = {
  'Healthy Rail': '#20C982',
  'Normal Weld': '#C6AD78',
  'Subsurface Void': '#EBA43B',
  'Surface Spalling': '#EA514A',
};

export const CLASS_DESCRIPTIONS: Record<string, string> = {
  'Healthy Rail':
    'No defect signature above the illustrative decision threshold. Baseline material response with nominal echo and flux patterns.',
  'Normal Weld':
    'Thermite weld with acceptable geometric signature. Porosity and trapped-slag indicators stay below the illustrative threshold.',
  'Subsurface Void':
    'Internal cavity or inclusion in the rail web / railhead, indicated by a distinct ultrasonic echo arrival and shadowed back-wall response.',
  'Surface Spalling':
    'Railhead surface flaking or shelling, indicated by a sharp magnetic flux leakage distortion near the running band.',
};

export const PRIORITY_LABELS: Record<string, string> = {
  P1: 'P1 — Within 24h',
  P2: 'P2 — This week',
  P3: 'P3 — Next run',
};

export const DEMO_META = {
  product: 'TRACKSENSE',
  tagline: 'Smarter Detection, Safer Railways',
  team: 'Team INNOVNEXA',
  event: 'Tech Expo 2027',
  hudLabel: 'CONCEPTUAL DIGITAL TWIN · SYNTHETIC DEMO DATA',
  demoInspectionId: 'TS-DEMO-2027-001',
};
