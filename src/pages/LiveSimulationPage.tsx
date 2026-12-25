import type { CSSProperties } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Gauge,
  MapPin,
  Pause,
  Play,
  PlayCircle,
  RotateCcw,
  TrainFront,
} from 'lucide-react';
import { Page } from '../components/common/Page';
import { ErrorState, LoadingBlock, Metric, PageHeader, SectionTitle, SyntheticNote } from '../components/common/Ui';
import { Donut } from '../components/charts/SignalCharts';
import { useSimClock } from '../hooks/useSimClock';
import { useSimulationStore } from '../store/simulationStore';
import { useServiceQuery } from '../hooks/useServiceQuery';
import { getInspectionEvents } from '../services/inspectionService';
import { getDemoMetrics } from '../services/maintenanceService';
import { CORRIDOR_LENGTH_M, formatChainage, mod1 } from '../data/demoRailway';
import { classColor, priorityColor, priorityLabel, severityColor } from '../utils/format';

/**
 * Live Simulation — inspection journey playback tied to the shared simulation
 * clock. A headless rAF clock advances the train while this page is mounted.
 */
export default function LiveSimulationPage() {
  useSimClock(true);
  const navigate = useNavigate();

  const playing = useSimulationStore((s) => s.playing);
  const speedKmh = useSimulationStore((s) => s.speedKmh);
  const progress = useSimulationStore((s) => s.progress);
  const chainageM = useSimulationStore((s) => s.chainageM);
  const chainageLabel = useSimulationStore((s) => s.chainageLabel);
  const togglePlaying = useSimulationStore((s) => s.togglePlaying);
  const resetSimulation = useSimulationStore((s) => s.resetSimulation);
  const setSpeed = useSimulationStore((s) => s.setSpeed);
  const seekToU = useSimulationStore((s) => s.seekToU);
  const focusDefect = useSimulationStore((s) => s.focusDefect);
  const startGuidedDemo = useSimulationStore((s) => s.startGuidedDemo);

  const eventsQ = useServiceQuery(getInspectionEvents);
  const metricsQ = useServiceQuery(getDemoMetrics);
  const events = [...(eventsQ.data ?? [])].sort((a, b) => a.chainageM - b.chainageM);
  const metrics = metricsQ.data;

  const encountered = events.filter((e) => chainageM >= e.chainageM).length;
  const secondsLeft = speedKmh > 0 ? ((1 - progress) * CORRIDOR_LENGTH_M) / (speedKmh / 3.6) : null;
  const eta =
    secondsLeft === null
      ? 'Set a speed above 0 km/h'
      : secondsLeft > 90
        ? `${Math.floor(secondsLeft / 60)} min ${Math.round(secondsLeft % 60)} s`
        : `${Math.round(secondsLeft)} s`;

  return (
    <Page>
      <PageHeader
        index="02"
        title="Live Simulation"
        subtitle="Replay the simulated inspection journey along the conceptual 3.2 km corridor. The clock, chainage and event log are driven by the same simulation store as the Digital Twin. All values are synthetic."
        actions={
          <>
            <button
              type="button"
              onClick={() => {
                startGuidedDemo();
                navigate('/twin');
              }}
              className="btn btn-gold text-xs"
            >
              <PlayCircle size={15} /> Start Guided Demo
            </button>
            <Link to="/twin" className="btn btn-primary text-xs">
              Open Digital Twin <ArrowRight size={14} />
            </Link>
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-12">
        {/* Playback control panel */}
        <section className="panel p-5 lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="label-caps text-green-soft">Inspection journey playback</div>
            <span
              className={`flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] ${
                playing ? 'text-emerald-bright' : 'text-amber'
              }`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${playing ? 'animate-pulse-dot bg-emerald-bright' : 'bg-amber'}`} />
              {playing ? 'Simulation running' : 'Simulation paused'}
            </span>
          </div>

          <div className="mt-5 flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
            <div>
              <div className="label-caps">Simulated chainage</div>
              <div className="num mt-1.5 font-display text-4xl font-semibold text-ivory sm:text-5xl">{chainageLabel}</div>
              <div className="mt-1.5 text-[11px] text-muted">
                {Math.round(chainageM)} m of {CORRIDOR_LENGTH_M} m synthetic loop · {speedKmh.toFixed(0)} km/h simulated
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={togglePlaying}
                className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-b from-[#2fd592] to-[#19b879] text-[#04140c] shadow-[0_6px_20px_rgba(32,201,130,0.28)] transition-transform hover:scale-[1.04] active:scale-95"
                aria-label={playing ? 'Pause simulation' : 'Play simulation'}
                title={playing ? 'Pause simulation' : 'Play simulation'}
              >
                {playing ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" />}
              </button>
              <button
                type="button"
                onClick={resetSimulation}
                className="btn btn-ghost px-3.5 py-2.5 text-xs"
                title="Reset to the start of the loop"
              >
                <RotateCcw size={14} /> Reset
              </button>
              <div className="ml-1 min-w-[150px]">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="label-caps">Speed</span>
                  <span className="num font-mono text-[12px] text-ivory">{speedKmh.toFixed(0)} km/h</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={120}
                  step={1}
                  value={speedKmh}
                  onChange={(e) => setSpeed(Number(e.target.value))}
                  aria-label="Simulated speed in km/h"
                  className="range-emerald mt-2 w-full cursor-pointer"
                  style={{ '--fill': `${(speedKmh / 120) * 100}%` } as CSSProperties}
                />
              </div>
            </div>
          </div>

          {/* Journey bar with event markers */}
          <div className="mt-7">
            <div className="relative h-2 rounded-full bg-[#0a130e]">
              <div
                className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-emerald to-emerald-bright transition-[width] duration-150"
                style={{ width: `${Math.max(1.5, progress * 100)}%` }}
              />
              {events.map((e) => (
                <button
                  key={e.id}
                  type="button"
                  onClick={() => {
                    seekToU(mod1(e.u - 10 / CORRIDOR_LENGTH_M));
                    if (playing) togglePlaying();
                  }}
                  title={`Rewind to just before ${e.id} · ${e.chainageLabel} (${e.defectClass})`}
                  aria-label={`Rewind to ${e.chainageLabel}, ${e.defectClass}`}
                  className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#070d09] transition-transform hover:scale-125"
                  style={{ left: `${e.u * 100}%`, background: classColor(e.defectClass), boxShadow: `0 0 10px ${classColor(e.defectClass)}88` }}
                />
              ))}
              <span
                className="pointer-events-none absolute top-1/2 h-4 w-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-ivory shadow-[0_0_12px_rgba(243,243,234,0.8)]"
                style={{ left: `${progress * 100}%` }}
              />
            </div>
            <div className="mt-2 flex justify-between font-mono text-[10px] text-muted">
              <span>KM 0+000</span>
              <span>KM 1+600 (50%)</span>
              <span>KM 3+200</span>
            </div>
          </div>

          <div className="mt-5 grid gap-4 border-t border-[#91d9b2]/10 pt-5 sm:grid-cols-3">
            <Metric label="Events encountered" value={`${encountered} / ${events.length || 6}`} hint="Synthetic events passed by the train clock" />
            <Metric label="Estimated loop time left" value={eta} hint="Based on current simulated speed" />
            <Metric label="Inspection methods" value="UT + MFL" hint="Existing datasets · no live sensors" />
          </div>
        </section>

        {/* Telemetry summary */}
        <aside className="panel flex flex-col gap-5 p-5 lg:col-span-4">
          <div className="label-caps text-green-soft">Journey telemetry</div>
          <div className="flex items-center gap-5">
            <Donut
              size={132}
              thickness={11}
              centerValue={`${(progress * 100).toFixed(0)}%`}
              centerLabel="Journey"
              segments={[
                { value: Math.max(0.001, progress), color: '#20C982', label: 'Travelled' },
                { value: Math.max(0.001, 1 - progress), color: '#163224', label: 'Remaining' },
              ]}
            />
            <div className="flex-1 space-y-3 text-[12px]">
              <div>
                <div className="label-caps">Simulated speed</div>
                <div className="num mt-1 font-display text-xl font-semibold text-ivory">
                  {speedKmh.toFixed(0)} <span className="text-xs font-medium text-muted">km/h</span>
                </div>
              </div>
              <div>
                <div className="label-caps">Next event</div>
                {(() => {
                  const next = events.find((e) => e.chainageM > chainageM) ?? events[0];
                  if (!next) return <div className="mt-1 text-muted">No events loaded</div>;
                  return (
                    <div className="mt-1">
                      <div className="font-mono text-[12px] text-ivory">{next.chainageLabel}</div>
                      <div className="mt-0.5 text-[11px]" style={{ color: classColor(next.defectClass) }}>
                        {next.defectClass}
                      </div>
                    </div>
                  );
                })()}
              </div>
            </div>
          </div>
          <div className="rounded-xl border border-[#91d9b2]/12 bg-[#0a130e]/60 px-3.5 py-1">
            <div className="flex items-center justify-between border-b border-[#91d9b2]/10 py-2">
              <span className="text-[11px] uppercase tracking-[0.12em] text-muted">Corridor</span>
              <span className="num text-[12px] text-ivory">{((metrics?.corridorLengthM ?? CORRIDOR_LENGTH_M) / 1000).toFixed(1)} km loop</span>
            </div>
            <div className="flex items-center justify-between border-b border-[#91d9b2]/10 py-2">
              <span className="text-[11px] uppercase tracking-[0.12em] text-muted">Gauge assumption</span>
              <span className="num text-[12px] text-ivory">1.435 m</span>
            </div>
            <div className="flex items-center justify-between py-2">
              <span className="text-[11px] uppercase tracking-[0.12em] text-muted">Data source</span>
              <span className="text-[12px] text-champagne">Synthetic demo</span>
            </div>
          </div>
          <div className="mt-auto flex items-start gap-2 text-[11px] leading-relaxed text-muted">
            <Gauge size={14} className="mt-0.5 shrink-0 text-green-soft" />
            Playback replays a scripted conceptual inspection journey. It is not a recording of a real railway run.
          </div>
        </aside>
      </div>

      {/* Event log / timeline */}
      <section className="mt-8">
        <SectionTitle
          eyebrow="Inspection playback timeline"
          title="Simulated defect events along the journey"
          right={
            <span className="hidden items-center gap-2 text-[10px] uppercase tracking-[0.14em] text-muted sm:flex">
              <MapPin size={12} className="text-emerald-bright" /> 6 synthetic events · clickable
            </span>
          }
        />

        {eventsQ.loading && <LoadingBlock label="Loading synthetic journey events…" rows={4} />}
        {eventsQ.error && <ErrorState message={eventsQ.error} />}

        {!eventsQ.loading && !eventsQ.error && (
          <div className="panel overflow-hidden">
            {events.map((e) => {
              const passed = chainageM >= e.chainageM;
              const deltaM = passed ? chainageM - e.chainageM : e.chainageM - chainageM;
              return (
                <div
                  key={e.id}
                  className={`flex flex-col gap-3 border-b border-[#91d9b2]/10 px-4 py-3.5 transition-colors last:border-b-0 sm:px-5 lg:flex-row lg:items-center ${
                    passed ? 'bg-emerald/[0.035]' : ''
                  }`}
                >
                  <div className="flex min-w-0 flex-1 items-start gap-3">
                    <span className="mt-0.5 shrink-0">
                      {passed ? (
                        <CheckCircle2 size={17} className="text-emerald-bright" aria-label="Encountered in this simulated pass" />
                      ) : (
                        <Clock size={17} className="text-muted/70" aria-label="Ahead in this simulated pass" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                        <span className="font-mono text-[12px] font-medium text-ivory">{e.id}</span>
                        <span className="font-mono text-[12px] text-green-soft">{e.chainageLabel}</span>
                        <span className="text-[11px] text-muted">{e.railSide}</span>
                        <span className="chip">{e.modality}</span>
                        <span className="text-[11.5px] font-medium" style={{ color: classColor(e.defectClass) }}>
                          {e.defectClass}
                        </span>
                        <span className="text-[10.5px]" style={{ color: severityColor(e.severity) }}>
                          {e.severity}
                        </span>
                        <span className="text-[10.5px] font-semibold uppercase tracking-[0.1em]" style={{ color: priorityColor(e.priority) }}>
                          {priorityLabel(e.priority)}
                        </span>
                      </div>
                      <p className="mt-1.5 text-[12px] leading-relaxed text-muted">{e.action}</p>
                    </div>
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center gap-2 lg:justify-end">
                    <span className="num mr-1 font-mono text-[10.5px] text-muted">
                      {passed ? `passed ${Math.round(deltaM)} m ago` : `${Math.round(deltaM)} m ahead`}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        seekToU(mod1(e.u - 10 / CORRIDOR_LENGTH_M));
                        if (playing) togglePlaying();
                      }}
                      className="btn btn-ghost px-3 py-1.5 text-[11.5px]"
                    >
                      <RotateCcw size={12} /> Rewind here
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        focusDefect(e.id);
                        navigate('/twin');
                      }}
                      className="btn btn-ghost px-3 py-1.5 text-[11.5px]"
                    >
                      <TrainFront size={12} /> Focus in Twin
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <div className="mt-5">
        <SyntheticNote>
          Live Simulation is a playback of a scripted conceptual journey. Chainage, speed, progress and event ordering come from the
          local synthetic demo dataset and are explicitly illustrative.
        </SyntheticNote>
      </div>
    </Page>
  );
}
