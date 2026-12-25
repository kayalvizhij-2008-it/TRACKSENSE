import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, ChevronRight, Pause, Play, RotateCcw, X } from 'lucide-react';
import { useSimulationStore } from '../../store/simulationStore';

interface GuidedStep {
  title: string;
  caption: string;
  duration: number;
  run: () => void;
}

/**
 * Guided presentation mode for judges. Runs a scripted sequence of scene
 * actions through the shared store: train → UT → defect reveal → MFL →
 * marker selection → signal analysis → maintenance priorities.
 */
export function GuidedDemo() {
  const navigate = useNavigate();
  const active = useSimulationStore((s) => s.guidedDemo);
  const paused = useSimulationStore((s) => s.guidedPaused);
  const step = useSimulationStore((s) => s.guidedStep);
  const done = useSimulationStore((s) => s.guidedDone);
  const token = useSimulationStore((s) => s.guidedToken);
  const toggleGuidedPause = useSimulationStore((s) => s.toggleGuidedPause);
  const stopGuidedDemo = useSimulationStore((s) => s.stopGuidedDemo);
  const startGuidedDemo = useSimulationStore((s) => s.startGuidedDemo);
  const setGuidedStep = useSimulationStore((s) => s.setGuidedStep);
  const finishGuided = useSimulationStore((s) => s.finishGuided);

  const elapsedRef = useRef(0);
  const lastRef = useRef(0);
  const lastUiRef = useRef(0);
  const [elapsed, setElapsed] = useState(0);

  const steps: GuidedStep[] = useMemo(
    () => [
      {
        title: 'Locomotive in motion',
        caption:
          'The inspection train moves along the simulated 3.2 km loop. Watch the locomotive and both carriages articulate through the curve.',
        duration: 9000,
        run: () => {
          navigate('/twin');
          const s = useSimulationStore.getState();
          useSimulationStore.setState({
            ut: false,
            mfl: false,
            scanBeam: true,
            particles: true,
            markers: true,
            riskOverlay: true,
            chainagePosts: true,
            railOpacity: 1,
            guidedDemo: true,
            guidedPaused: false,
            guidedDone: false,
          });
          s.resetSimulation();
          s.setSpeed(72);
          s.setCameraMode('side');
          s.selectDefect(null);
          s.setDrawerOpen(false);
          s.setDrawerTab('inspect');
        },
      },
      {
        title: 'Ultrasonic inspection',
        caption:
          'UT is enabled. Emerald acoustic waves expand over the rail ahead of the train while the scan beam sweeps the track. This is an explanatory visualisation.',
        duration: 10000,
        run: () => {
          const s = useSimulationStore.getState();
          s.setDrawerOpen(false);
          s.selectDefect(null);
          s.setCameraMode('elevated');
          useSimulationStore.setState({ ut: true, mfl: false, scanBeam: true, railOpacity: 0.6 });
        },
      },
      {
        title: 'Internal defect reveal',
        caption:
          'The camera flies to KM 2+400 on the left rail. The rail turns translucent to reveal an illustrative subsurface void and fatigue crack. The floating A-scan is synthetic.',
        duration: 11000,
        run: () => {
          const s = useSimulationStore.getState();
          s.focusDefect('TS-005');
          useSimulationStore.setState({ ut: true, mfl: false, scanBeam: true, railOpacity: 0.42 });
        },
      },
      {
        title: 'Magnetic flux leakage',
        caption:
          'MFL is enabled at KM 2+880 on the right rail. Champagne and emerald arcs loop over the railhead and distort near an illustrative surface spalling indication.',
        duration: 11000,
        run: () => {
          const s = useSimulationStore.getState();
          s.focusDefect('TS-006');
          useSimulationStore.setState({ ut: false, mfl: true, scanBeam: false, railOpacity: 0.85 });
        },
      },
      {
        title: 'Defect marker selection',
        caption:
          'A synthetic event marker is selected. The camera focuses the rail section, the overlay ribbon highlights it, and the drawer shows classification and provenance.',
        duration: 10000,
        run: () => {
          const s = useSimulationStore.getState();
          s.focusDefect('TS-001');
          s.setDrawerOpen(true);
          s.setDrawerTab('inspect');
          useSimulationStore.setState({ ut: true, mfl: false, scanBeam: true, railOpacity: 0.5, markers: true });
        },
      },
      {
        title: 'Signal analysis',
        caption:
          'Raw and processed A-scans, FFT spectrum, wavelet scalogram and MFL leakage traces are compared side by side. Every trace is synthetic and labelled illustrative.',
        duration: 11000,
        run: () => {
          useSimulationStore.setState({ compareEnabled: false, guidedPaused: false });
          navigate('/signals');
        },
      },
      {
        title: 'Maintenance prioritisation',
        caption:
          'Synthetic events become a P1 / P2 / P3 queue with illustrative risk scores and recommended actions. Select an item to focus its location in the Digital Twin.',
        duration: 13000,
        run: () => {
          useSimulationStore.setState({ guidedPaused: false });
          navigate('/maintenance');
        },
      },
    ],
    [navigate],
  );

  // Run the current step's actions whenever the demo starts, restarts or advances.
  useEffect(() => {
    if (!active) return;
    steps[step]?.run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, step, token, steps]);

  // Reset timers on start / restart.
  useEffect(() => {
    if (!active) return;
    elapsedRef.current = 0;
    lastRef.current = performance.now();
    lastUiRef.current = 0;
    setElapsed(0);
  }, [active, token]);

  // Pause / resume the simulation together with the guided timer.
  useEffect(() => {
    if (!active || done) return;
    useSimulationStore.setState({ playing: !paused });
  }, [active, paused, done]);

  // rAF timer (updates React state only at ~10 Hz for the progress bar).
  useEffect(() => {
    if (!active) return;
    let raf = 0;
    const tick = (now: number) => {
      const dt = Math.min(80, now - lastRef.current);
      lastRef.current = now;
      const st = useSimulationStore.getState();
      if (!st.guidedPaused && !st.guidedDone) {
        elapsedRef.current += dt;
        const dur = steps[st.guidedStep]?.duration ?? 9000;
        if (elapsedRef.current >= dur) {
          elapsedRef.current = 0;
          lastUiRef.current = 0;
          setElapsed(0);
          if (st.guidedStep < steps.length - 1) st.setGuidedStep(st.guidedStep + 1);
          else st.finishGuided();
        } else if (now - lastUiRef.current > 100) {
          lastUiRef.current = now;
          setElapsed(elapsedRef.current);
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [active, steps]);

  const exit = () => {
    stopGuidedDemo();
    useSimulationStore.setState({ playing: true, guidedPaused: false });
  };

  const current = steps[Math.min(step, steps.length - 1)];
  const progress = done ? 1 : Math.min(1, elapsed / current.duration);

  return (
    <AnimatePresence>
      {active && (
        <motion.div
          key="guided-demo"
          initial={{ opacity: 0, y: -14 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -14 }}
          transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          className="pointer-events-none fixed left-1/2 top-[64px] z-[60] w-[min(94vw,600px)] -translate-x-1/2"
        >
          <div className="hud pointer-events-auto rounded-2xl px-4 py-3.5 shadow-panel">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="chip border-champagne/35 text-champagne">
                  <span className="h-1.5 w-1.5 rounded-full bg-champagne" />
                  Guided Demo
                </span>
                <span className="num font-mono text-[11px] text-muted">
                  {done ? 'Complete' : `${step + 1} / ${steps.length}`}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                {!done && (
                  <button
                    type="button"
                    onClick={toggleGuidedPause}
                    className="icon-btn h-8 w-8"
                    aria-label={paused ? 'Resume guided demo' : 'Pause guided demo'}
                    title={paused ? 'Resume guided demo' : 'Pause guided demo'}
                  >
                    {paused ? <Play size={14} /> : <Pause size={14} />}
                  </button>
                )}
                <button
                  type="button"
                  onClick={exit}
                  className="icon-btn h-8 w-8"
                  aria-label="Exit guided demo"
                  title="Exit guided demo"
                >
                  <X size={15} />
                </button>
              </div>
            </div>

            {done ? (
              <div className="mt-3 flex items-start gap-3">
                <CheckCircle2 size={20} className="mt-0.5 shrink-0 text-emerald-bright" />
                <div className="min-w-0 flex-1">
                  <div className="font-display text-[15px] font-semibold text-ivory">Guided demo complete</div>
                  <p className="mt-1 text-[12px] leading-relaxed text-muted">
                    You saw the moving train, UT and MFL inspection layers, a defect reveal, signal analysis and the maintenance
                    queue. All data is synthetic demonstration data.
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button type="button" onClick={startGuidedDemo} className="btn btn-ghost px-3 py-1.5 text-xs">
                      <RotateCcw size={13} /> Restart
                    </button>
                    <button type="button" onClick={exit} className="btn btn-primary px-3 py-1.5 text-xs">
                      Exit demo <ChevronRight size={13} />
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <>
                <div className="mt-2.5 font-display text-[16px] font-semibold text-ivory">{current.title}</div>
                <p className="mt-1 text-[12.5px] leading-relaxed text-green-soft/90">{current.caption}</p>
                <div className="mt-3 h-1 overflow-hidden rounded-full bg-[#0a130e]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-emerald to-emerald-bright transition-[width] duration-150 ease-linear"
                    style={{ width: `${progress * 100}%` }}
                  />
                </div>
                <div className="mt-2.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-1">
                    {steps.map((s, i) => (
                      <button
                        key={s.title}
                        type="button"
                        onClick={() => {
                          elapsedRef.current = 0;
                          setElapsed(0);
                          setGuidedStep(i);
                        }}
                        aria-label={`Go to demo step ${i + 1}: ${s.title}`}
                        title={s.title}
                        className={`h-1.5 rounded-full transition-all ${
                          i === step ? 'w-5 bg-emerald-bright' : i < step ? 'w-1.5 bg-emerald/70' : 'w-1.5 bg-[#91d9b2]/25'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-[10px] text-muted">
                    {paused ? 'Paused — press play to continue' : 'Synthetic demo · illustrative values'}
                  </span>
                </div>
              </>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
