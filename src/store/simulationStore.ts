import { create } from 'zustand';
import type { CameraMode, SimulationSettings } from '../types';
import { CORRIDOR_LENGTH_M, chainageFromU, formatChainage, mod1 } from '../data/demoRailway';

/**
 * Mutable runtime clock shared by the 3D scenes.
 * The train position changes every frame here WITHOUT React re-renders.
 * A throttled mirror (10 Hz) is written into the Zustand store for the HUD.
 */
export const simRuntime = {
  u: 0.012,
  /** extra heading offset for the landing scroll camera (radians) */
  landingYaw: 0,
  landingPitch: 0,
};

export type LayerKey = 'ut' | 'mfl' | 'scanBeam' | 'particles' | 'markers' | 'riskOverlay' | 'chainagePosts';
export type DrawerTab = 'inspect' | 'events' | 'layers';

interface SimulationStore extends SimulationSettings {
  speedKmh: number;
  playing: boolean;
  /** Display mirrors, updated at ~10 Hz. */
  progress: number;
  chainageM: number;
  chainageLabel: string;
  cameraMode: CameraMode;
  selectedDefectId: string | null;
  drawerOpen: boolean;
  drawerTab: DrawerTab;
  focusToken: number;
  compareEnabled: boolean;
  guidedPaused: boolean;
  guidedStep: number;
  guidedDone: boolean;
  guidedToken: number;

  setPlaying: (playing: boolean) => void;
  togglePlaying: () => void;
  setSpeed: (kmh: number) => void;
  resetSimulation: () => void;
  seekToU: (u: number) => void;
  toggleLayer: (key: LayerKey) => void;
  setRailOpacity: (v: number) => void;
  setQuality: (q: SimulationSettings['quality']) => void;
  setParticles: (v: boolean) => void;
  setCameraMode: (mode: CameraMode) => void;
  selectDefect: (id: string | null, opts?: { openDrawer?: boolean }) => void;
  focusDefect: (id: string) => void;
  focusChainage: (u: number) => void;
  setDrawerOpen: (open: boolean) => void;
  setDrawerTab: (tab: DrawerTab) => void;
  setCompareEnabled: (v: boolean) => void;
  exitFreeFocus: () => void;
  startGuidedDemo: () => void;
  toggleGuidedPause: () => void;
  stopGuidedDemo: () => void;
  setGuidedStep: (step: number) => void;
  finishGuided: () => void;
}

export const useSimulationStore = create<SimulationStore>((set, get) => ({
  playing: true,
  speedKmh: 48,
  progress: simRuntime.u,
  chainageM: chainageFromU(simRuntime.u),
  chainageLabel: formatChainage(chainageFromU(simRuntime.u)),
  cameraMode: 'front',
  selectedDefectId: null,
  drawerOpen: true,
  drawerTab: 'inspect',
  focusToken: 0,
  compareEnabled: false,
  guidedPaused: false,
  guidedStep: 0,
  guidedDone: false,
  guidedToken: 0,

  ut: false,
  mfl: false,
  scanBeam: true,
  particles: true,
  markers: true,
  riskOverlay: true,
  chainagePosts: true,
  railOpacity: 1,
  quality: 'high',
  guidedDemo: false,

  setPlaying: (playing) => set({ playing }),
  togglePlaying: () => set((s) => ({ playing: !s.playing })),
  setSpeed: (kmh) => set({ speedKmh: Math.max(0, Math.min(120, kmh)) }),
  resetSimulation: () => {
    simRuntime.u = 0.004;
    set({
      progress: simRuntime.u,
      chainageM: chainageFromU(simRuntime.u),
      chainageLabel: formatChainage(chainageFromU(simRuntime.u)),
      playing: true,
    });
  },
  seekToU: (u) => {
    simRuntime.u = mod1(u);
    set({
      progress: simRuntime.u,
      chainageM: chainageFromU(simRuntime.u),
      chainageLabel: formatChainage(chainageFromU(simRuntime.u)),
    });
  },
  toggleLayer: (key) => set((s) => ({ [key]: !s[key] }) as Pick<SimulationStore, LayerKey>),
  setRailOpacity: (v) => set({ railOpacity: Math.max(0.1, Math.min(1, v)) }),
  setQuality: (q) => set({ quality: q }),
  setParticles: (v) => set({ particles: v }),
  setCameraMode: (mode) => set({ cameraMode: mode }),
  selectDefect: (id, opts) =>
    set((s) => ({
      selectedDefectId: id,
      drawerOpen: opts?.openDrawer ? true : s.drawerOpen,
      drawerTab: id && opts?.openDrawer ? 'inspect' : s.drawerTab,
    })),
  focusDefect: (id) =>
    set((s) => ({
      selectedDefectId: id,
      drawerOpen: true,
      drawerTab: 'inspect',
      cameraMode: 'free',
      focusToken: s.focusToken + 1,
    })),
  focusChainage: (u) => {
    focusRuntime.chainageU = u;
    set((s) => ({
      cameraMode: 'free',
      focusToken: s.focusToken + 1,
      selectedDefectId: null,
    }));
  },
  setDrawerOpen: (open) => set({ drawerOpen: open }),
  setDrawerTab: (tab) => set({ drawerTab: tab }),
  setCompareEnabled: (v) => set({ compareEnabled: v }),
  exitFreeFocus: () => {
    const mode = get().cameraMode;
    if (mode === 'free') set({ cameraMode: 'front' });
  },
  startGuidedDemo: () =>
    set((s) => ({ guidedDemo: true, guidedPaused: false, guidedStep: 0, guidedDone: false, guidedToken: s.guidedToken + 1 })),
  toggleGuidedPause: () => set((s) => ({ guidedPaused: !s.guidedPaused })),
  stopGuidedDemo: () => set({ guidedDemo: false, guidedPaused: false, guidedDone: false }),
  setGuidedStep: (step) => set({ guidedStep: step }),
  finishGuided: () => set({ guidedDone: true, guidedPaused: true }),
}));

/** Extra non-reactive focus target for chainage posts. */
export const focusRuntime: { chainageU: number | null } = { chainageU: null };

/** Advance the train clock. Call once per frame from the active scene or headless clock. */
export function advanceSimulation(dtSec: number): void {
  const s = useSimulationStore.getState();
  if (!s.playing) return;
  const dt = Math.min(dtSec, 0.1);
  const metresPerSec = s.speedKmh / 3.6;
  simRuntime.u = mod1(simRuntime.u + (metresPerSec * dt) / CORRIDOR_LENGTH_M);
}

let lastTelemetrySync = 0;

/** Mirror runtime position into the store at ~10 Hz (never 60 Hz). */
export function syncTelemetry(nowMs: number, force = false): void {
  if (!force && nowMs - lastTelemetrySync < 100) return;
  lastTelemetrySync = nowMs;
  const chainageM = chainageFromU(simRuntime.u);
  const label = formatChainage(chainageM);
  const s = useSimulationStore.getState();
  if (Math.abs(s.progress - simRuntime.u) < 0.00002 && s.chainageLabel === label) return;
  useSimulationStore.setState({ progress: simRuntime.u, chainageM, chainageLabel: label });
}

export function statusFromState(playing: boolean): 'Inspecting' | 'Standby' | 'Paused' {
  return playing ? 'Inspecting' : 'Standby';
}
