import type {
  DemoMetrics,
  InspectionEvent,
  MaintenanceRecommendation,
  PipelineStage,
  SignalDataset,
  TrackSection,
} from '../types';
import { SYNTHETIC_INSPECTION_EVENTS } from '../data/demoDefects';
import { SYNTHETIC_SIGNALS } from '../data/demoSignals';
import {
  SYNTHETIC_INSPECTION_HISTORY,
  SYNTHETIC_MAINTENANCE,
  SYNTHETIC_RISK_TREND,
  SYNTHETIC_SECTIONS,
} from '../data/demoMaintenance';
import { INSPECTION_PIPELINE, SYNTHETIC_METRICS } from '../data/demoMetrics';

export interface RiskTrendPoint {
  run: string;
  corridorRisk: number;
  p1: number;
  coverage: number;
}

export interface InspectionHistoryRow {
  id: string;
  date: string;
  method: string;
  coverage: string;
  flagged: number;
  status: string;
}

/**
 * Data provider contract.
 * A future FastAPI backend can implement this same contract and replace
 * `demoDataProvider` in the service modules without UI changes.
 */
export interface TrackSenseDataProvider {
  fetchInspectionEvents(): Promise<InspectionEvent[]>;
  fetchSignals(): Promise<SignalDataset[]>;
  fetchMaintenanceQueue(): Promise<MaintenanceRecommendation[]>;
  fetchTrackSections(): Promise<TrackSection[]>;
  fetchDemoMetrics(): Promise<DemoMetrics>;
  fetchPipelineStages(): Promise<PipelineStage[]>;
  fetchRiskTrend(): Promise<RiskTrendPoint[]>;
  fetchInspectionHistory(): Promise<InspectionHistoryRow[]>;
}

const LATENCY_MS = 90;

function respond<T>(value: T): Promise<T> {
  return new Promise((resolve) => {
    setTimeout(() => resolve(value), LATENCY_MS);
  });
}

/** Local synthetic demo provider. No network requests are made. */
export const demoDataProvider: TrackSenseDataProvider = {
  fetchInspectionEvents: () => respond(SYNTHETIC_INSPECTION_EVENTS),
  fetchSignals: () => respond(SYNTHETIC_SIGNALS),
  fetchMaintenanceQueue: () => respond(SYNTHETIC_MAINTENANCE),
  fetchTrackSections: () => respond(SYNTHETIC_SECTIONS),
  fetchDemoMetrics: () => respond(SYNTHETIC_METRICS),
  fetchPipelineStages: () => respond(INSPECTION_PIPELINE),
  fetchRiskTrend: () => respond(SYNTHETIC_RISK_TREND),
  fetchInspectionHistory: () => respond(SYNTHETIC_INSPECTION_HISTORY),
};
