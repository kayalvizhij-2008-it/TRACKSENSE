import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  ArrowRight,
  ChevronDown,
  Cpu,
  Database,
  Monitor,
  ScanSearch,
  Waves,
  Wrench,
} from 'lucide-react';
import { Logo } from '../common/Logo';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { useSimulationStore } from '../../store/simulationStore';
import { DEMO_META, CLASS_COLORS } from '../../data/demoRailway';

gsap.registerPlugin(ScrollTrigger);

const SceneHost = lazy(() => import('../scene/SceneHost'));

const STAGE_COUNT = 6;
const TOTAL_HEIGHT_VH = 620;

const WORKFLOW_STEPS = [
  { icon: Database, label: 'Data Input', note: 'Existing UT & MFL inspection datasets' },
  { icon: Waves, label: 'Signal Processing', note: 'Denoise, normalise, FFT & wavelet features' },
  { icon: Cpu, label: 'AI Analysis', note: 'Conceptual 1D-CNN feature learning' },
  { icon: ScanSearch, label: 'Defect Classification', note: 'Four classes with illustrative confidence' },
  { icon: Monitor, label: 'Visualization', note: 'Digital twin, chainage & signal views' },
  { icon: Wrench, label: 'Predictive Maintenance', note: 'Priority queue & section risk insights' },
];

function SimTelemetryCard() {
  const speedKmh = useSimulationStore((s) => s.speedKmh);
  const chainageLabel = useSimulationStore((s) => s.chainageLabel);
  const progress = useSimulationStore((s) => s.progress);
  const playing = useSimulationStore((s) => s.playing);
  return (
    <div className="hud hidden w-[236px] rounded-xl p-4 lg:block">
      <div className="flex items-center justify-between">
        <span className="label-caps text-green-soft">Simulated telemetry</span>
        <span className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-emerald-bright">
          <span className={`h-1.5 w-1.5 rounded-full bg-emerald-bright ${playing ? 'animate-pulse-dot' : 'opacity-40'}`} />
          {playing ? 'Running' : 'Paused'}
        </span>
      </div>
      <div className="mt-3.5 space-y-2.5">
        <div className="flex items-baseline justify-between">
          <span className="text-[11px] text-muted">Speed</span>
          <span className="num font-mono text-sm text-ivory">{speedKmh.toFixed(0)} km/h</span>
        </div>
        <div className="flex items-baseline justify-between">
          <span className="text-[11px] text-muted">Chainage</span>
          <span className="num font-mono text-sm text-ivory">{chainageLabel}</span>
        </div>
        <div>
          <div className="flex items-baseline justify-between">
            <span className="text-[11px] text-muted">Simulated progress</span>
            <span className="num font-mono text-xs text-green-soft">{(progress * 100).toFixed(0)}%</span>
          </div>
          <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-[#0a130e]">
            <div className="h-full rounded-full bg-gradient-to-r from-emerald to-emerald-bright" style={{ width: `${Math.max(2, progress * 100)}%` }} />
          </div>
        </div>
      </div>
      <div className="mt-3 border-t border-[#91d9b2]/10 pt-2.5 text-[10px] leading-relaxed text-muted">
        Illustrative values from a local simulation clock. Not live train or sensor data.
      </div>
    </div>
  );
}

function HeroPanel({ onExplore, onEnter }: { onExplore: () => void; onEnter?: () => void }) {
  return (
    <div className="pointer-events-auto relative max-w-[640px]">
      <div className="chip mb-5 inline-flex border-champagne/30 text-champagne">
        <span className="h-1.5 w-1.5 rounded-full bg-champagne" />
        {DEMO_META.hudLabel}
      </div>
      <div className="mb-3 font-mono text-[10px] font-medium uppercase tracking-[0.24em] text-emerald-bright/90">
        AI-Powered Railway Track Monitoring //
      </div>
      <h1 className="font-display text-[46px] font-bold leading-[0.95] tracking-[-0.03em] sm:text-6xl lg:text-[78px]">
        <span className="text-gradient-emerald">TRACK</span>
        <span className="text-gradient-gold">SENSE</span>
      </h1>
      <p className="mt-4 font-display text-lg font-medium text-champagne sm:text-2xl">Smarter Detection, Safer Railways.</p>
      <p className="mt-4 max-w-[520px] text-[13.5px] leading-relaxed text-green-soft/90 sm:text-[15px]">
        An intelligent railway inspection and predictive maintenance concept. TrackSense analyses existing ultrasonic (UT) and
        magnetic flux leakage (MFL) inspection datasets — no physical scanning and no live sensor feed.
      </p>
      <div className="mt-7 flex flex-wrap items-center gap-3">
        {onEnter ? (
          <button type="button" onClick={onEnter} className="btn btn-primary px-5 py-2.5 text-sm">
            Enter Digital Twin <ArrowRight size={16} />
          </button>
        ) : (
          <Link to="/twin" className="btn btn-primary px-5 py-2.5 text-sm">
            Enter Digital Twin <ArrowRight size={16} />
          </Link>
        )}
        <button type="button" onClick={onExplore} className="btn btn-ghost px-5 py-2.5 text-sm">
          Explore the Technology
        </button>
      </div>
      <div className="mt-7 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px] font-medium uppercase tracking-[0.16em] text-muted">
        <span className="text-green-soft">Team INNOVNEXA</span>
        <span className="h-1 w-1 rounded-full bg-champagne/80" />
        <span>Tech Expo 2027</span>
        <span className="h-1 w-1 rounded-full bg-emerald/80" />
        <span>Software-only concept</span>
      </div>
    </div>
  );
}

function StagePanel({ stage, onEnter, onExplore }: { stage: number; onEnter: () => void; onExplore: () => void }) {
  if (stage === 0) return <HeroPanel onExplore={onExplore} onEnter={onEnter} />;

  const wrap = 'pointer-events-auto relative max-w-[560px]';
  const kicker = 'font-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-emerald-bright/90';
  const heading = 'mt-2.5 font-display text-3xl font-semibold leading-[1.05] text-ivory sm:text-[42px]';
  const body = 'mt-4 text-[13.5px] leading-relaxed text-green-soft/90 sm:text-[15px]';

  if (stage === 1) {
    return (
      <div className={wrap}>
        <div className={kicker}>Scene 02 // Inspection</div>
        <h2 className={heading}>
          A closer look at the <span className="text-emerald-bright">running rail</span>
        </h2>
        <p className={body}>
          TrackSense works from existing inspection records, not a live scan. In this demo, a simulated scan beam sweeps the
          track as the camera drops to rail level, showing where an inspection vehicle would focus attention.
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          <span className="chip border-emerald-bright/30 text-emerald-bright">Scan beam active</span>
          <span className="chip">Rail-level camera</span>
          <span className="chip">Synthetic demo data</span>
        </div>
      </div>
    );
  }

  if (stage === 2) {
    return (
      <div className={wrap}>
        <div className={kicker}>Scene 03 // Ultrasonic Testing</div>
        <h2 className={heading}>
          See beneath the <span className="text-emerald-bright">railhead</span>
        </h2>
        <p className={body}>
          Ultrasonic testing sends high-frequency sound into the rail. Internal fatigue cracks and cavities return echoes before
          the back-wall echo. The translucent cutaway reveals an illustrative subsurface void; the floating trace is a synthetic A-scan.
        </p>
        <ul className="mt-5 space-y-2 text-[13px] text-ivory/90">
          {['Expanding acoustic wave rings', 'Internal fatigue crack and subsurface void', 'Synthetic A-scan, labelled illustrative'].map((t) => (
            <li key={t} className="flex items-center gap-2.5">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-bright" />
              {t}
            </li>
          ))}
        </ul>
        <Link to="/signals" className="btn btn-ghost mt-6 text-xs">
          Open Signal Analysis <ArrowRight size={14} />
        </Link>
      </div>
    );
  }

  if (stage === 3) {
    return (
      <div className={wrap}>
        <div className={kicker}>Scene 04 // Magnetic Flux Leakage</div>
        <h2 className={heading}>
          Read the surface by its <span className="text-champagne">field</span>
        </h2>
        <p className={body}>
          MFL inspection magnetises the rail and measures leakage flux. Surface spalling and thermite weld imperfections distort
          that field. Champagne and emerald arcs explain the idea; the distortion shown here is illustrative, not a validated model.
        </p>
        <ul className="mt-5 space-y-2 text-[13px] text-ivory/90">
          {['Field-inspired arcs looping over the railhead', 'Surface spalling and weld anomaly highlight', 'Synthetic MFL leakage trace'].map((t) => (
            <li key={t} className="flex items-center gap-2.5">
              <span className="h-1.5 w-1.5 rounded-full bg-champagne" />
              {t}
            </li>
          ))}
        </ul>
      </div>
    );
  }

  if (stage === 4) {
    return (
      <div className={wrap}>
        <div className={kicker}>Scene 05 // Risk Visualisation</div>
        <h2 className={heading}>
          From signal to <span className="text-amber">section risk</span>
        </h2>
        <p className={body}>
          Corridor sections illuminate with their simulated condition. Emerald marks healthy track, amber marks a warning and red
          marks a critical indication. Every score is illustrative and derived from the synthetic events in this demo.
        </p>
        <div className="mt-5 grid max-w-md grid-cols-3 gap-2.5">
          {[
            ['Healthy', '92%', CLASS_COLORS['Healthy Rail']],
            ['Warning', '5%', '#EBA43B'],
            ['Critical', '3%', '#EA514A'],
          ].map(([label, value, color]) => (
            <div key={label} className="hud-soft rounded-lg px-3 py-3">
              <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.14em] text-muted">
                <span className="h-1.5 w-1.5 rounded-full" style={{ background: color }} />
                {label}
              </div>
              <div className="num mt-1.5 font-display text-xl font-semibold text-ivory">{value}</div>
            </div>
          ))}
        </div>
        <p className="mt-3 text-[10.5px] uppercase tracking-[0.14em] text-muted">Illustrative corridor condition mix · synthetic demo</p>
      </div>
    );
  }

  return (
    <div className="pointer-events-auto relative w-full max-w-3xl">
      <div className={kicker}>Scene 06 // Workflow</div>
      <h2 className={heading}>
        From inspection data to <span className="text-emerald-bright">maintenance insight</span>
      </h2>
      <p className="mt-3.5 max-w-2xl text-[13.5px] leading-relaxed text-green-soft/90 sm:text-[15px]">
        A software-only pipeline: existing UT and MFL datasets become features, then illustrative classifications, then a
        visual digital twin and a prioritised maintenance queue.
      </p>
      <div className="mt-6 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        {WORKFLOW_STEPS.map((step, i) => {
          const Icon = step.icon;
          return (
            <div key={step.label} className="hud-soft group relative rounded-lg px-3.5 py-3">
              <div className="flex items-center justify-between">
                <Icon size={16} className="text-emerald-bright" />
                <span className="num font-mono text-[10px] text-champagne/80">0{i + 1}</span>
              </div>
              <div className="mt-2 text-[12.5px] font-semibold text-ivory">{step.label}</div>
              <div className="mt-0.5 text-[10.5px] leading-snug text-muted">{step.note}</div>
            </div>
          );
        })}
      </div>
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <Link to="/twin" className="btn btn-primary px-5 py-2.5 text-sm">
          Open Digital Twin <ArrowRight size={16} />
        </Link>
        <Link to="/inspection" className="btn btn-ghost px-5 py-2.5 text-sm">
          Explore Inspection Intelligence
        </Link>
      </div>
      <p className="mt-4 text-[11px] text-muted">
        {DEMO_META.team} · {DEMO_META.event} · Synthetic demonstration data only. No trained model, live sensors or real-world accuracy is claimed.
      </p>
    </div>
  );
}

export default function LandingPage() {
  const reduced = useReducedMotion();
  const scrollT = useRef(0);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [stage, setStage] = useState(0);
  const setPlaying = useSimulationStore((s) => s.setPlaying);

  useEffect(() => {
    if (reduced) {
      setPlaying(false);
      return;
    }
    setPlaying(true);
    const wrapper = wrapperRef.current;
    if (!wrapper) return;
    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: wrapper,
        start: 'top top',
        end: 'bottom bottom',
        onUpdate: (self) => {
          scrollT.current = self.progress;
          const s = Math.min(STAGE_COUNT - 1, Math.floor(self.progress * STAGE_COUNT));
          setStage((prev) => (prev === s ? prev : s));
        },
      });
    }, wrapper);
    return () => ctx.revert();
  }, [reduced, setPlaying]);

  const landingState = useMemo(
    () => ({ stage: reduced ? 0 : stage, scrollT, reducedMotion: reduced }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [stage, reduced],
  );

  const scrollToProgress = useCallback(
    (p: number) => {
      const wrapper = wrapperRef.current;
      if (!wrapper) return;
      const max = wrapper.scrollHeight - window.innerHeight;
      window.scrollTo({ top: Math.max(0, p * max), behavior: reduced ? 'auto' : 'smooth' });
    },
    [reduced],
  );

  const goTwin = useCallback(() => {
    scrollToProgress(1);
  }, [scrollToProgress]);

  return (
    <div className="relative bg-obsidian text-ivory">
      {/* 3D scene layer */}
      <div className="fixed inset-0 z-0">
        <Suspense
          fallback={
            <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-obsidian">
              <div className="label-caps text-emerald-bright/90">Assembling railway digital twin</div>
              <div className="loading-bar h-0.5 w-44 rounded-full" />
            </div>
          }
        >
          <SceneHost variant="landing" landing={landingState} />
        </Suspense>
      </div>

      {/* Cinematic scrim for text legibility (left side only) */}
      <div className="pointer-events-none fixed inset-0 z-10 bg-[linear-gradient(90deg,rgba(5,10,7,0.86)_0%,rgba(5,10,7,0.55)_34%,rgba(5,10,7,0.08)_58%,rgba(5,10,7,0)_78%)]" />
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-10 h-28 bg-gradient-to-t from-[#050a07]/85 to-transparent" />

      {/* Landing top nav */}
      <header className="fixed inset-x-0 top-0 z-40">
        <div className="mx-auto flex h-16 max-w-[1600px] items-center justify-between gap-3 px-4 sm:px-7">
          <Link to="/" aria-label="TrackSense home" className="rounded-md">
            <Logo size={32} />
          </Link>
          <div className="flex items-center gap-2 sm:gap-3">
            <span className="chip hidden border-champagne/25 text-champagne md:inline-flex">
              <span className="h-1.5 w-1.5 rounded-full bg-champagne" />
              SYNTHETIC DEMO DATA
            </span>
            <Link to="/signals" className="hidden rounded-md px-3 py-2 text-[12px] font-medium text-muted transition-colors hover:text-ivory sm:block">
              Signal Analysis
            </Link>
            <Link to="/twin" className="btn btn-ghost px-3.5 py-2 text-xs sm:text-[13px]">
              Enter Digital Twin <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </header>

      {reduced ? (
        /* Reduced-motion layout: static hero + workflow in normal flow */
        <div className="relative z-20">
          <section className="flex min-h-[100dvh] items-center px-5 pb-16 pt-24 sm:px-10 lg:px-16">
            <HeroPanel onExplore={() => document.getElementById('landing-workflow')?.scrollIntoView({ behavior: 'auto' })} />
          </section>
          <section id="landing-workflow" className="flex min-h-[70dvh] items-center bg-[#050a07]/80 px-5 py-16 backdrop-blur-sm sm:px-10 lg:px-16">
            <StagePanel stage={5} onEnter={goTwin} onExplore={() => undefined} />
          </section>
        </div>
      ) : (
        <>
          {/* Scroll spacer that drives the GSAP ScrollTrigger timeline */}
          <div ref={wrapperRef} style={{ height: `${TOTAL_HEIGHT_VH}vh` }} aria-hidden="true" />

          {/* Sticky overlay panels */}
          <div className="pointer-events-none fixed inset-0 z-20 flex items-center px-5 pb-16 pt-24 sm:px-10 lg:px-16">
            <AnimatePresence mode="wait">
              <motion.div
                key={stage}
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -14 }}
                transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
                className="w-full"
              >
                <StagePanel stage={stage} onEnter={goTwin} onExplore={() => scrollToProgress(0.2)} />
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Telemetry card */}
          <div className="pointer-events-none fixed right-6 top-20 z-20">
            <SimTelemetryCard />
          </div>

          {/* Scroll hint */}
          <div className="pointer-events-none fixed inset-x-0 bottom-5 z-20 flex items-center justify-between px-5 sm:px-10 lg:px-16">
            <div className="flex items-center gap-2 text-[10px] font-medium uppercase tracking-[0.2em] text-muted">
              <span className="relative flex h-5 w-3 items-start justify-center rounded-full border border-[#91d9b2]/35">
                <span className="mt-1 h-1.5 w-0.5 animate-pulse rounded-full bg-emerald-bright" />
              </span>
              Scroll to explore
              <ChevronDown size={13} className="animate-bounce text-emerald-bright/80" />
            </div>
            <div className="hidden items-center gap-1.5 sm:flex">
              {Array.from({ length: STAGE_COUNT }, (_, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => scrollToProgress(i / (STAGE_COUNT - 1))}
                  aria-label={`Go to scene ${i + 1}`}
                  className={`pointer-events-auto h-1.5 rounded-full transition-all duration-300 ${
                    stage === i ? 'w-7 bg-emerald-bright' : 'w-1.5 bg-[#91d9b2]/30 hover:bg-[#91d9b2]/60'
                  }`}
                />
              ))}
            </div>
            <div className="hidden text-[10px] uppercase tracking-[0.18em] text-muted/80 lg:block">
              Drag the scene to look around
            </div>
          </div>
        </>
      )}
    </div>
  );
}
