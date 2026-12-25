import type { InspectionEvent } from '../types';
import { CORRIDOR_LENGTH_M, formatChainage } from './demoRailway';

interface Seed {
  id: string;
  chainageM: number;
  railSide: InspectionEvent['railSide'];
  modality: InspectionEvent['modality'];
  defectClass: InspectionEvent['defectClass'];
  severity: InspectionEvent['severity'];
  depthMm: number;
  lengthMm: number;
  confidence: number;
  priority: InspectionEvent['priority'];
  action: string;
  description: string;
}

const SEEDS: Seed[] = [
  {
    id: 'TS-001',
    chainageM: 520,
    railSide: 'LEFT RAIL',
    modality: 'UT',
    defectClass: 'Subsurface Void',
    severity: 'High',
    depthMm: 14.2,
    lengthMm: 38,
    confidence: 0.94,
    priority: 'P1',
    action: 'Re-scan the weld zone with focused UT and plan web reinforcement within 24 hours.',
    description:
      'Illustrative internal cavity indication below the railhead, with a secondary echo and reduced back-wall amplitude.',
  },
  {
    id: 'TS-002',
    chainageM: 1040,
    railSide: 'RIGHT RAIL',
    modality: 'MFL',
    defectClass: 'Surface Spalling',
    severity: 'Moderate',
    depthMm: 3.1,
    lengthMm: 54,
    confidence: 0.88,
    priority: 'P2',
    action: 'Inspect running band at the next possession and schedule rail grinding this week.',
    description:
      'Illustrative shallow flaking along the running band, shown as a local magnetic flux leakage distortion.',
  },
  {
    id: 'TS-003',
    chainageM: 1460,
    railSide: 'LEFT RAIL',
    modality: 'UT',
    defectClass: 'Normal Weld',
    severity: 'Low',
    depthMm: 1.0,
    lengthMm: 22,
    confidence: 0.91,
    priority: 'P3',
    action: 'No immediate action. Keep the thermite weld in the next scheduled inspection run.',
    description:
      'Illustrative thermite weld with a nominal geometric echo. Porosity and trapped-slag indicators stay below the demo threshold.',
  },
  {
    id: 'TS-004',
    chainageM: 1880,
    railSide: 'RIGHT RAIL',
    modality: 'UT',
    defectClass: 'Healthy Rail',
    severity: 'None',
    depthMm: 0,
    lengthMm: 0,
    confidence: 0.97,
    priority: 'P3',
    action: 'No action required. Continue routine monitoring.',
    description:
      'Illustrative healthy rail baseline: clean back-wall echo with no internal reflector above the noise floor.',
  },
  {
    id: 'TS-005',
    chainageM: 2400,
    railSide: 'LEFT RAIL',
    modality: 'UT',
    defectClass: 'Subsurface Void',
    severity: 'Critical',
    depthMm: 22.4,
    lengthMm: 61,
    confidence: 0.96,
    priority: 'P1',
    action: 'Restrict speed on the section and complete a manual verification within 24 hours.',
    description:
      'Illustrative deep fatigue cavity in the web / railhead transition. Largest simulated reflector of the demo corridor.',
  },
  {
    id: 'TS-006',
    chainageM: 2880,
    railSide: 'RIGHT RAIL',
    modality: 'MFL',
    defectClass: 'Surface Spalling',
    severity: 'High',
    depthMm: 5.4,
    lengthMm: 76,
    confidence: 0.92,
    priority: 'P1',
    action: 'Plan an urgent railhead inspection and surface repair within 24 hours.',
    description:
      'Illustrative advanced railhead spalling. Simulated flux leakage shows a wide, asymmetric anomaly with two peaks.',
  },
];

export const SYNTHETIC_INSPECTION_EVENTS: InspectionEvent[] = SEEDS.map((s) => ({
  ...s,
  chainageLabel: formatChainage(s.chainageM),
  u: s.chainageM / CORRIDOR_LENGTH_M,
  isDefect: s.defectClass === 'Subsurface Void' || s.defectClass === 'Surface Spalling',
}));

export const DEFECT_CLASSES: InspectionEvent['defectClass'][] = [
  'Healthy Rail',
  'Normal Weld',
  'Subsurface Void',
  'Surface Spalling',
];
