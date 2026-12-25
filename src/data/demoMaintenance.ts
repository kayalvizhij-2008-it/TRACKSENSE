import type { InspectionEvent, MaintenanceRecommendation, TrackSection } from '../types';
import { SYNTHETIC_INSPECTION_EVENTS } from './demoDefects';
import { CORRIDOR_LENGTH_M, formatChainage } from './demoRailway';

export const MAINTENANCE_WINDOWS: Record<string, string> = {
  P1: 'Within 24 hours',
  P2: 'This week',
  P3: 'Next scheduled run',
};

export const SYNTHETIC_MAINTENANCE: MaintenanceRecommendation[] = SYNTHETIC_INSPECTION_EVENTS.map((e) => {
  const windowLabel = MAINTENANCE_WINDOWS[e.priority];
  const baseRisk = e.severity === 'Critical' ? 92 : e.severity === 'High' ? 78 : e.severity === 'Moderate' ? 55 : e.severity === 'Low' ? 24 : 8;
  return {
    id: `MR-${e.id.slice(3)}`,
    defectId: e.id,
    priority: e.priority,
    windowLabel,
    title:
      e.defectClass === 'Healthy Rail'
        ? 'Routine monitoring — healthy section'
        : e.defectClass === 'Normal Weld'
          ? 'Monitor thermite weld at next run'
          : `Intervene at ${e.chainageLabel}`,
    chainageLabel: e.chainageLabel,
    railSide: e.railSide,
    defectClass: e.defectClass,
    action: e.action,
    riskScore: baseRisk,
    rationale: `Illustrative score derived from synthetic severity (${e.severity}) and confidence (${(e.confidence * 100).toFixed(0)}%). Not a validated prediction.`,
  };
});

/** Eight illustrative corridor sections of 400 m each. */
export const SYNTHETIC_SECTIONS: TrackSection[] = Array.from({ length: 8 }, (_, i) => {
  const startM = i * 400;
  const endM = startM + 400;
  const inSection = SYNTHETIC_INSPECTION_EVENTS.filter((e) => e.chainageM >= startM && e.chainageM < endM);
  const worst = inSection.reduce<InspectionEvent | null>((acc, e) => {
    const rank = (x: InspectionEvent) => ({ Critical: 4, High: 3, Moderate: 2, Low: 1, None: 0 })[x.severity];
    if (!acc || rank(e) > rank(acc)) return e;
    return acc;
  }, null);
  const condition = worst ? (worst.severity === 'Critical' || worst.severity === 'High' ? 'critical' : worst.severity === 'None' ? 'healthy' : 'warning') : 'healthy';
  const riskScore = worst
    ? { Critical: 92, High: 76, Moderate: 52, Low: 24, None: 9 }[worst.severity]
    : 12 + ((i * 7) % 9);
  return {
    id: `SEC-0${i + 1}`,
    label: `${formatChainage(startM)} — ${formatChainage(endM % CORRIDOR_LENGTH_M)}`,
    startM,
    endM,
    startU: startM / CORRIDOR_LENGTH_M,
    endU: (endM % CORRIDOR_LENGTH_M || CORRIDOR_LENGTH_M) / CORRIDOR_LENGTH_M,
    condition,
    riskScore: Math.min(100, riskScore),
    summary: worst
      ? `${worst.defectClass} indication (${worst.severity}) at ${worst.chainageLabel}.`
      : 'No synthetic event above the demo threshold in this section.',
  };
});

export const SYNTHETIC_RISK_TREND = [
  { run: 'Run 01', corridorRisk: 42, p1: 3, coverage: 64 },
  { run: 'Run 02', corridorRisk: 39, p1: 3, coverage: 71 },
  { run: 'Run 03', corridorRisk: 37, p1: 3, coverage: 78 },
  { run: 'Run 04', corridorRisk: 35, p1: 3, coverage: 86 },
  { run: 'Run 05', corridorRisk: 33, p1: 3, coverage: 93 },
  { run: 'Run 06', corridorRisk: 31, p1: 3, coverage: 100 },
];

export const SYNTHETIC_INSPECTION_HISTORY = [
  { id: 'RUN-06', date: '18 Dec 2026', method: 'UT + MFL', coverage: '100%', flagged: 4, status: 'Synthetic run' },
  { id: 'RUN-05', date: '11 Dec 2026', method: 'UT + MFL', coverage: '93%', flagged: 4, status: 'Synthetic run' },
  { id: 'RUN-04', date: '04 Dec 2026', method: 'UT', coverage: '86%', flagged: 3, status: 'Synthetic run' },
  { id: 'RUN-03', date: '27 Nov 2026', method: 'UT + MFL', coverage: '78%', flagged: 3, status: 'Synthetic run' },
  { id: 'RUN-02', date: '20 Nov 2026', method: 'MFL', coverage: '71%', flagged: 2, status: 'Synthetic run' },
];
