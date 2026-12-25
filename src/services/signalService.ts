import type { SignalDataset } from '../types';
import { demoDataProvider } from './demoDataProvider';

/** Signal domain access (synthetic datasets). */
export async function getSignalData(): Promise<SignalDataset[]> {
  return demoDataProvider.fetchSignals();
}

export async function getSignalForDefect(defectId: string): Promise<SignalDataset | undefined> {
  const all = await getSignalData();
  return all.find((s) => s.defectId === defectId);
}
