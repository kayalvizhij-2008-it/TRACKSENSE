import type { CSSProperties, ReactNode } from 'react';
import {
  Box,
  Eye,
  Magnet,
  Maximize,
  Minimize,
  MoveHorizontal,
  Orbit,
  Pause,
  Play,
  RotateCcw,
  ScanLine,
  Sparkles,
  TrainFront,
  Waves,
  PlayCircle,
  type LucideIcon,
} from 'lucide-react';
import { useSimulationStore, type LayerKey } from '../../store/simulationStore';
import type { CameraMode } from '../../types';
import { useFullscreen } from '../../hooks/useFullscreen';

const CAMERA_MODES: { id: CameraMode; label: string; icon: LucideIcon }[] = [
  { id: 'front', label: 'Front View', icon: TrainFront },
  { id: 'side', label: 'Side Tracking', icon: MoveHorizontal },
  { id: 'elevated', label: 'Elevated View', icon: Eye },
  { id: 'isometric', label: 'Isometric View', icon: Box },
  { id: 'free', label: 'Free Exploration', icon: Orbit },
];

type QuickLayer = Extract<LayerKey, 'ut' | 'mfl' | 'scanBeam' | 'particles'>;

const LAYERS: { key: QuickLayer; label: string; icon: LucideIcon; hint: string }[] = [
  { key: 'ut', label: 'UT waves', icon: Waves, hint: 'Ultrasonic wave visualisation' },
  { key: 'mfl', label: 'MFL field', icon: Magnet, hint: 'Magnetic flux leakage field lines' },
  { key: 'scanBeam', label: 'Scan beam', icon: ScanLine, hint: 'Moving inspection scan beam' },
  { key: 'particles', label: 'Particles', icon: Sparkles, hint: 'Inspection and dust particles' },
];

function TipButton({
  active,
  onClick,
  label,
  hint,
  children,
  className = '',
}: {
  active?: boolean;
  onClick: () => void;
  label: string;
  hint?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span className="group relative inline-flex">
      <button
        type="button"
        onClick={onClick}
        data-active={active ? 'true' : 'false'}
        aria-label={label}
        aria-pressed={active}
        title={hint ? `${label} — ${hint}` : label}
        className={`icon-btn ${className}`}
      >
        {children}
      </button>
      <span
        role="tooltip"
        className="pointer-events-none absolute -top-9 left-1/2 z-50 -translate-x-1/2 whitespace-nowrap rounded-md border border-[#91d9b2]/20 bg-[#070d09]/96 px-2 py-1 text-[10px] font-medium text-ivory opacity-0 shadow-panel transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100"
      >
        {label}
      </span>
    </span>
  );
}

export function BottomControlBar() {
  const playing = useSimulationStore((s) => s.playing);
  const speedKmh = useSimulationStore((s) => s.speedKmh);
  const progress = useSimulationStore((s) => s.progress);
  const chainageLabel = useSimulationStore((s) => s.chainageLabel);
  const cameraMode = useSimulationStore((s) => s.cameraMode);
  const guidedDemo = useSimulationStore((s) => s.guidedDemo);
  const togglePlaying = useSimulationStore((s) => s.togglePlaying);
  const resetSimulation = useSimulationStore((s) => s.resetSimulation);
  const setSpeed = useSimulationStore((s) => s.setSpeed);
  const setCameraMode = useSimulationStore((s) => s.setCameraMode);
  const toggleLayer = useSimulationStore((s) => s.toggleLayer);
  const startGuidedDemo = useSimulationStore((s) => s.startGuidedDemo);
  const utOn = useSimulationStore((s) => s.ut);
  const mflOn = useSimulationStore((s) => s.mfl);
  const scanOn = useSimulationStore((s) => s.scanBeam);
  const particlesOn = useSimulationStore((s) => s.particles);
  const layers: Record<QuickLayer, boolean> = { ut: utOn, mfl: mflOn, scanBeam: scanOn, particles: particlesOn };
  const { isFullscreen, toggleFullscreen } = useFullscreen();

  const camLabel = CAMERA_MODES.find((c) => c.id === cameraMode)?.label ?? cameraMode;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-2 pb-2 sm:px-4 sm:pb-3">
      <div className="pointer-events-auto mx-auto flex max-w-[1560px] flex-col gap-2 rounded-2xl border border-[#91d9b2]/15 bg-[#070d09]/90 px-2.5 py-2 shadow-panel backdrop-blur-md xl:flex-row xl:items-center xl:gap-3 xl:px-3.5">
        {/* Playback + speed */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={togglePlaying}
            aria-label={playing ? 'Pause simulation' : 'Play simulation'}
            title={playing ? 'Pause simulation' : 'Play simulation'}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-b from-[#2fd592] to-[#19b879] text-[#04140c] shadow-[0_6px_20px_rgba(32,201,130,0.28)] transition-transform hover:scale-[1.04] active:scale-95"
          >
            {playing ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" />}
          </button>
          <TipButton onClick={resetSimulation} label="Reset simulation" hint="Return to KM 0+013">
            <RotateCcw size={16} />
          </TipButton>
          <div className="ml-1">
            <div className="flex items-baseline justify-between gap-3">
              <span className="label-caps">Speed</span>
              <span className="num font-mono text-[12px] font-medium text-ivory">
                {speedKmh.toFixed(0)} <span className="text-[10px] text-muted">km/h</span>
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={120}
              step={1}
              value={speedKmh}
              onChange={(e) => setSpeed(Number(e.target.value))}
              aria-label="Simulated train speed in km/h"
              className="range-emerald mt-2 w-28 cursor-pointer sm:w-36"
              style={{ '--fill': `${(speedKmh / 120) * 100}%` } as CSSProperties}
            />
          </div>
        </div>

        <div className="hidden h-8 w-px bg-[#91d9b2]/12 xl:block" />

        {/* Chainage + status */}
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-3">
              <span className="label-caps">
                Chainage <span className="ml-1 text-champagne/80">· {camLabel}</span>
              </span>
              <span
                className={`flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] ${
                  playing ? 'text-emerald-bright' : 'text-amber'
                }`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${playing ? 'animate-pulse-dot bg-emerald-bright' : 'bg-amber'}`} />
                {playing ? 'Inspecting' : 'Standby'}
              </span>
            </div>
            <div className="mt-1 flex items-center gap-2.5">
              <span className="num whitespace-nowrap font-mono text-[13px] font-medium text-ivory">{chainageLabel}</span>
              <div className="h-1 min-w-[70px] flex-1 overflow-hidden rounded-full bg-[#0a130e]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-emerald to-emerald-bright"
                  style={{ width: `${Math.max(2, progress * 100)}%` }}
                />
              </div>
              <span className="num w-9 text-right font-mono text-[11px] text-muted">{(progress * 100).toFixed(0)}%</span>
            </div>
          </div>
        </div>

        <div className="hidden h-8 w-px bg-[#91d9b2]/12 xl:block" />

        {/* Layers, camera presets, guided demo, fullscreen */}
        <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-0.5 xl:pb-0">
          <div className="flex shrink-0 items-center gap-1 rounded-xl border border-[#91d9b2]/12 bg-[#0a130e]/70 p-1">
            {LAYERS.map((l) => {
              const Icon = l.icon;
              return (
                <TipButton key={l.key} active={layers[l.key]} onClick={() => toggleLayer(l.key)} label={l.label} hint={l.hint}>
                  <Icon size={15} />
                </TipButton>
              );
            })}
          </div>

          <div className="flex shrink-0 items-center gap-1 rounded-xl border border-[#91d9b2]/12 bg-[#0a130e]/70 p-1" role="group" aria-label="Camera presets">
            {CAMERA_MODES.map((c) => {
              const Icon = c.icon;
              return (
                <TipButton key={c.id} active={cameraMode === c.id} onClick={() => setCameraMode(c.id)} label={c.label}>
                  <Icon size={15} />
                </TipButton>
              );
            })}
          </div>

          <button
            type="button"
            onClick={startGuidedDemo}
            title="Start the guided presentation for judges"
            className={`btn btn-gold shrink-0 px-3 py-2 text-[12px] ${guidedDemo ? 'border-champagne bg-champagne/15' : ''}`}
          >
            <PlayCircle size={15} />
            {guidedDemo ? 'Restart Demo' : 'Guided Demo'}
          </button>

          <TipButton onClick={toggleFullscreen} label={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}>
            {isFullscreen ? <Minimize size={15} /> : <Maximize size={15} />}
          </TipButton>
        </div>
      </div>
    </div>
  );
}
