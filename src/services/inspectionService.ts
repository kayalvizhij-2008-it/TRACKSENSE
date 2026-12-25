import type { InspectionEvent, PipelineStage } from '../types';
import { demoDataProvider } from './demoDataProvider';

/** Inspection domain access. Swap the provider for a FastAPI client later. */
export async function getInspectionEvents(): Promise<InspectionEvent[]> {
  return demoDataProvider.fetchInspectionEvents();
}

export async function getInspectionEvent(id: string): Promise<InspectionEvent | undefined> {
  const events = await getInspectionEvents();
  return events.find((e) => e.id === id);
}

export async function getPipelineStages(): Promise<PipelineStage[]> {
  return demoDataProvider.fetchPipelineStages();
}
