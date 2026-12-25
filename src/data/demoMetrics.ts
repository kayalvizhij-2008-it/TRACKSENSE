import type { DemoMetrics, PipelineStage } from '../types';
import { CORRIDOR_LENGTH_M, GAUGE_LABEL, GAUGE_M } from './demoRailway';
import { SYNTHETIC_INSPECTION_EVENTS } from './demoDefects';
import { SYNTHETIC_SECTIONS } from './demoMaintenance';

export const SYNTHETIC_METRICS: DemoMetrics = {
  corridorLengthM: CORRIDOR_LENGTH_M,
  gaugeM: GAUGE_M,
  gaugeLabel: GAUGE_LABEL,
  healthyPct: 92,
  warningPct: 5,
  criticalPct: 3,
  syntheticEvents: SYNTHETIC_INSPECTION_EVENTS.length,
  simulatedInspectedPct: 68,
  confidenceMean:
    SYNTHETIC_INSPECTION_EVENTS.reduce((acc, e) => acc + e.confidence, 0) / SYNTHETIC_INSPECTION_EVENTS.length,
  sections: SYNTHETIC_SECTIONS.length,
};

export const INSPECTION_PIPELINE: PipelineStage[] = [
  {
    id: 'upload',
    index: '01',
    title: 'Data Upload',
    summary: 'Existing UT and MFL inspection datasets are loaded as the input for analysis.',
    detail:
      'In the concept, inspection files from an existing data source are imported. The demo shows two synthetic inputs: an ultrasonic A-scan trace and an MFL leakage channel. No live sensor connection exists in this prototype.',
    io: 'Input: UT A-scan · MFL leakage channel',
    provenance: 'Demonstration: synthetic samples generated in the browser.',
  },
  {
    id: 'preprocess',
    index: '02',
    title: 'Preprocessing & Denoising',
    summary: 'Noise reduction and normalisation make the signals comparable across runs.',
    detail:
      'A weighted moving-average filter reduces high-frequency noise. A soft gate suppresses values below the noise floor, and the signal is normalised to a peak amplitude of 1.0.',
    io: 'Output: denoised, normalised waveform',
    provenance: 'Demonstration: 7-tap smoothing filter on synthetic waveform.',
  },
  {
    id: 'features',
    index: '03',
    title: 'FFT / Wavelet Analysis',
    summary: 'Spectral and time–frequency features expose defect signatures.',
    detail:
      'A Hann-windowed FFT gives the frequency spectrum. A continuous Mexican-hat wavelet transform gives a scalogram, which separates a local echo from background noise and the back-wall reflection.',
    io: 'Output: frequency spectrum · wavelet scalogram',
    provenance: 'Demonstration: computed from the synthetic waveform.',
  },
  {
    id: 'classify',
    index: '04',
    title: '1D-CNN Classification',
    summary: 'A conceptual 1D convolutional network maps features to four classes.',
    detail:
      'The concept uses stacked 1D convolution and pooling blocks followed by dense layers and a softmax output. The four classes are Healthy Rail, Normal Weld, Subsurface Void and Surface Spalling. The demo shows illustrative class scores only; no model is trained, loaded or evaluated here.',
    io: 'Output: class probabilities (illustrative)',
    provenance: 'Conceptual architecture — not a trained or deployed model.',
  },
];
