import type { DemoMetrics, MaintenanceRecommendation, TrackSection } from '../types';
import { demoDataProvider, type InspectionHistoryRow, type RiskTrendPoint } from './demoDataProvider';

/** Maintenance & corridor domain access. */
export async function getMaintenanceQueue(): Promise<MaintenanceRecommendation[]> {
  return demoDataProvider.fetchMaintenanceQueue();
}

export async function getTrackSections(): Promise<TrackSection[]> {
  return demoDataProvider.fetchTrackSections();
}

export async function getDemoMetrics(): Promise<DemoMetrics> {
  return demoDataProvider.fetchDemoMetrics();
}

export async function getRiskTrend(): Promise<RiskTrendPoint[]> {
  return demoDataProvider.fetchRiskTrend();
}

export async function getInspectionHistory(): Promise<InspectionHistoryRow[]> {
  return demoDataProvider.fetchInspectionHistory();
}
