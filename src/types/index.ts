/**
 * TrackSense — shared domain types.
 * All data in this frontend is synthetic / illustrative demonstration data.
 */

export type DefectClass = 'Healthy Rail' | 'Normal Weld' | 'Subsurface Void' | 'Surface Spalling';
export type RailSide = 'LEFT RAIL' | 'RIGHT RAIL';
export type Modality = 'UT' | 'MFL';
export type Severity = 'None' | 'Low' | 'Moderate' | 'High' | 'Critical';
export type Priority = 'P1' | 'P2' | 'P3';
export type Condition = 'healthy' | 'warning' | 'critical';

export type CameraMode = 'front' | 'side' | 'elevated' | 'isometric' | 'free';

/** A single synthetic inspection event / defect record along the corridor. */
export interface InspectionEvent {
  id: string;
  chainageLabel: string;
  chainageM: number;
  /** Normalised position along the track spline (0..1). */
  u: number;
  railSide: RailSide;
  modality: Modality;
  defectClass: DefectClass;
  severity: Severity;
  /** Illustrative depth in millimetres (synthetic). */
  depthMm: number;
  /** Illustrative length in millimetres (synthetic). */
  lengthMm: number;
  /** Illustrative confidence score (0..1), not a validated model output. */
  confidence: number;
  priority: Priority;
  action: string;
  description: string;
  /** Whether this event is a real defect indication or a reference/healthy class. */
  isDefect: boolean;
}

/** Alias kept for clarity in analytics views. */
export type DefectRecord = InspectionEvent;

export interface TrackSection {
  id: string;
  label: string;
  startM: number;
  endM: number;
  startU: number;
  endU: number;
  condition: Condition;
  /** Illustrative risk score 0..100 (synthetic). */
  riskScore: number;
  summary: string;
}

export interface SignalDataset {
  id: string;
  defectId: string;
  modality: Modality;
  label: string;
  sampleRateMHz: number;
  /** Raw ultrasonic A-scan (amplitude, arbitrary units, synthetic). */
  raw: number[];
  /** Processed / denoised waveform. */
  processed: number[];
  /** FFT magnitude spectrum. */
  fftFreqMHz: number[];
  fftMagnitude: number[];
  /** Wavelet scalogram: scale rows × time columns (synthetic). */
  scalogram: number[][];
  /** MFL leakage signal (channels, arbitrary units, synthetic). */
  mfl: number[];
  /** Time axis for waveforms (µs or mm). */
  timeAxis: number[];
  timeUnit: string;
  /** Regions of interest (index ranges) in the processed/raw arrays. */
  roi: { label: string; from: number; to: number }[];
  provenance: string;
}

export interface MaintenanceRecommendation {
  id: string;
  defectId: string;
  priority: Priority;
  windowLabel: string;
  title: string;
  chainageLabel: string;
  railSide: RailSide;
  defectClass: DefectClass;
  action: string;
  /** Illustrative risk index 0..100 (synthetic). */
  riskScore: number;
  rationale: string;
}

export interface DemoMetrics {
  corridorLengthM: number;
  gaugeM: number;
  gaugeLabel: string;
  healthyPct: number;
  warningPct: number;
  criticalPct: number;
  syntheticEvents: number;
  simulatedInspectedPct: number;
  confidenceMean: number;
  sections: number;
}

export interface TrainState {
  playing: boolean;
  speedKmh: number;
  /** Normalised chainage progress 0..1 (display value, updated at ~10 Hz). */
  progress: number;
  chainageM: number;
  chainageLabel: string;
  status: 'Inspecting' | 'Standby' | 'Paused';
}

export interface SimulationSettings {
  ut: boolean;
  mfl: boolean;
  scanBeam: boolean;
  particles: boolean;
  markers: boolean;
  riskOverlay: boolean;
  chainagePosts: boolean;
  railOpacity: number;
  quality: 'high' | 'low';
  guidedDemo: boolean;
}

export interface PipelineStage {
  id: string;
  index: string;
  title: string;
  summary: string;
  detail: string;
  io: string;
  provenance: string;
}
