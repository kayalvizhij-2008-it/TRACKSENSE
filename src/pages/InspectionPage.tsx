import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, ArrowRight, Cpu, Database, SlidersHorizontal } from 'lucide-react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Page } from '../components/common/Page';
import {
  ErrorState,
  KeyValue,
  LoadingBlock,
  PageHeader,
  SectionTitle,
  SyntheticNote,
} from '../components/common/Ui';
import { MiniSignal, Scalogram, WaveformChart } from '../components/charts/SignalCharts';
import {
  AXIS_LINE,
  AXIS_TICK,
  GRID_STROKE,
  TOOLTIP_ITEM_STYLE,
  TOOLTIP_LABEL_STYLE,
  TOOLTIP_STYLE,
} from '../components/charts/chartTheme';
import { useServiceQuery } from '../hooks/useServiceQuery';
import { getInspectionEvents, getPipelineStages } from '../services/inspectionService';
import { getSignalData } from '../services/signalService';
import { CLASS_DESCRIPTIONS } from '../data/demoRailway';
import { DEFECT_CLASSES } from '../data/demoDefects';
import { UT_TIME_MAX } from '../data/demoSignals';
import { classColor } from '../utils/format';

const STAGE_ICONS = [Database, SlidersHorizontal, Activity, Cpu];

const CNN_BLOCKS = [
  { name: 'Input', detail: '512 × 1 trace' },
  { name: 'Conv1D · 32', detail: 'kernel 7 · ReLU' },
  { name: 'MaxPool', detail: 'pool 2' },
  { name: 'Conv1D · 64', detail: 'kernel 5 · ReLU' },
  { name: 'MaxPool', detail: 'pool 2' },
  { name: 'Conv1D · 128', detail: 'kernel 3 · ReLU' },
  { name: 'GlobalAvgPool', detail: 'flatten' },
  { name: 'Dense · 64', detail: 'ReLU · dropout' },
  { name: 'Softmax · 4', detail: 'class scores' },
];

const CLASS_WEIGHTS: Record<string, number> = {
  'Healthy Rail': 0.22,
  'Normal Weld': 0.22,
  'Subsurface Void': 0.28,
  'Surface Spalling': 0.28,
};

/**
 * Inspection Intelligence — conceptual four-stage pipeline.
 * Clearly separates architecture from a trained or deployed model.
 */
export default function InspectionPage() {
  const [activeStage, setActiveStage] = useState(0);
  const [eventId, setEventId] = useState('TS-005');

  const stagesQ = useServiceQuery(getPipelineStages);
  const eventsQ = useServiceQuery(getInspectionEvents);
  const signalsQ = useServiceQuery(getSignalData);

  const stages = stagesQ.data ?? [];
  const events = eventsQ.data ?? [];
  const signals = signalsQ.data ?? [];
  const event = events.find((e) => e.id === eventId) ?? events[0];
  const dataset = signals.find((s) => s.defectId === event?.id) ?? signals[0];

  const fftData = useMemo(
    () => (dataset ? dataset.fftFreqMHz.map((f, i) => ({ f, m: dataset.fftMagnitude[i] })) : []),
    [dataset],
  );

  const classScores = useMemo(() => {
    if (!event) return [];
    const conf = event.confidence;
    const rest = 1 - conf;
    const totalW = Object.values(CLASS_WEIGHTS).reduce((a, b) => a + b, 0);
    return DEFECT_CLASSES.map((cls) => ({
      cls,
      score: cls === event.defectClass ? conf : (rest * CLASS_WEIGHTS[cls]) / totalW,
    })).sort((a, b) => b.score - a.score);
  }, [event]);

  const roiBands = useMemo(
    () => (dataset ? dataset.roi.map((r) => ({ label: r.label, from: r.from, to: r.to })) : []),
    [dataset],
  );

  const loading = stagesQ.loading || eventsQ.loading || signalsQ.loading;
  const error = stagesQ.error || eventsQ.error || signalsQ.error;

  return (
    <Page>
      <PageHeader
        index="03"
        title="Inspection Intelligence"
        subtitle="A conceptual software pipeline that turns existing UT and MFL inspection datasets into defect classifications. Every visual on this page is an explanation of the idea — not a trained or deployed model."
        actions={
          <>
            <Link to="/twin" className="btn btn-ghost text-xs">
              Open Digital Twin
            </Link>
            <Link to="/signals" className="btn btn-primary text-xs">
              Open Signal Analysis <ArrowRight size={14} />
            </Link>
          </>
        }
      />

      {loading && <LoadingBlock label="Loading synthetic pipeline demo…" rows={5} />}
      {error && <ErrorState message={error} />}

      {!loading && !error && event && dataset && (
        <>
          {/* Pipeline stepper */}
          <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-4" role="tablist" aria-label="Inspection pipeline stages">
            {stages.map((st, i) => {
              const Icon = STAGE_ICONS[i] ?? Database;
              const active = i === activeStage;
              return (
                <button
                  key={st.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveStage(i)}
                  className={`relative rounded-xl border p-4 text-left transition-all duration-200 ${
                    active
                      ? 'border-emerald-bright/45 bg-gradient-to-b from-emerald/15 to-[#0a130e]/85 shadow-glow'
                      : 'border-[#91d9b2]/12 bg-[#0a130e]/60 hover:border-[#91d9b2]/30 hover:bg-[#14271c]/60'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="num font-mono text-[10px] tracking-[0.12em] text-champagne">STAGE {st.index}</span>
                    <Icon size={16} className={active ? 'text-emerald-bright' : 'text-green-soft/70'} />
                  </div>
                  <div className="mt-2.5 font-display text-[15px] font-semibold text-ivory">{st.title}</div>
                  <div className="mt-1 text-[11.5px] leading-relaxed text-muted">{st.summary}</div>
                  {active && <span className="absolute inset-x-4 -bottom-px h-0.5 rounded-full bg-gradient-to-r from-emerald to-champagne" />}
                </button>
              );
            })}
          </div>

          <div className="mt-6 grid gap-5 lg:grid-cols-12">
            <div className="space-y-5 lg:col-span-8">
              {/* Active stage detail */}
              <section className="panel p-5 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="label-caps text-emerald-bright/85">
                      Stage {stages[activeStage]?.index} · {stages[activeStage]?.title}
                    </div>
                    <h2 className="mt-1.5 font-display text-xl font-semibold text-ivory sm:text-2xl">{stages[activeStage]?.title}</h2>
                  </div>
                  <span className="chip border-champagne/30 font-mono text-champagne">{stages[activeStage]?.io}</span>
                </div>
                <p className="mt-3 max-w-3xl text-[13.5px] leading-relaxed text-green-soft/90">{stages[activeStage]?.detail}</p>

                <div className="mt-5">
                  {activeStage === 0 && (
                    <div className="grid gap-4 md:grid-cols-2">
                      <div className="rounded-xl border border-[#91d9b2]/12 bg-[#07100b]/70 p-4">
                        <div className="flex items-center justify-between">
                          <span className="label-caps text-green-soft">UT input · synthetic A-scan</span>
                          <span className="chip">512 samples</span>
                        </div>
                        <div className="mt-3">
                          <MiniSignal values={dataset.raw.slice(0, 256)} color="#42E6A0" height={78} ariaLabel="Synthetic UT input trace for stage one" />
                        </div>
                        <p className="mt-2.5 text-[11px] leading-relaxed text-muted">
                          Existing ultrasonic trace represented at a nominal 20 MHz sample rate. Amplitude is arbitrary and illustrative.
                        </p>
                      </div>
                      <div className="rounded-xl border border-[#91d9b2]/12 bg-[#07100b]/70 p-4">
                        <div className="flex items-center justify-between">
                          <span className="label-caps text-champagne">MFL input · synthetic leakage channel</span>
                          <span className="chip">384 points</span>
                        </div>
                        <div className="mt-3">
                          <MiniSignal values={dataset.mfl} color="#C6AD78" height={78} ariaLabel="Synthetic MFL input trace for stage one" />
                        </div>
                        <p className="mt-2.5 text-[11px] leading-relaxed text-muted">
                          Leakage-flux channel across a 2.0 m window. Shown as an existing dataset, not a live sensor feed.
                        </p>
                      </div>
                    </div>
                  )}

                  {activeStage === 1 && (
                    <div className="grid gap-4 xl:grid-cols-2">
                      <div>
                        <div className="mb-2 flex items-center justify-between">
                          <span className="label-caps">Raw A-scan</span>
                          <span className="text-[10px] text-muted">noise + echoes</span>
                        </div>
                        <WaveformChart
                          values={dataset.raw}
                          color="#91D9B2"
                          xMax={UT_TIME_MAX}
                          xUnit="time (µs)"
                          height={190}
                          ariaLabel="Raw synthetic ultrasonic A-scan before denoising"
                        />
                      </div>
                      <div>
                        <div className="mb-2 flex items-center justify-between">
                          <span className="label-caps text-emerald-bright">Processed waveform</span>
                          <span className="text-[10px] text-muted">7-tap smooth · soft gate · normalised</span>
                        </div>
                        <WaveformChart
                          values={dataset.processed}
                          color="#42E6A0"
                          xMax={UT_TIME_MAX}
                          xUnit="time (µs)"
                          roi={roiBands}
                          height={190}
                          ariaLabel="Processed and normalised synthetic ultrasonic waveform"
                        />
                      </div>
                    </div>
                  )}

                  {activeStage === 2 && (
                    <div className="grid gap-4 xl:grid-cols-2">
                      <div>
                        <div className="mb-2 flex items-center justify-between">
                          <span className="label-caps">FFT frequency spectrum</span>
                          <span className="text-[10px] text-muted">Hann window · 256 points</span>
                        </div>
                        <div className="h-[218px] rounded-lg border border-[#91d9b2]/12 bg-[#07100b] p-2">
                          <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={fftData} margin={{ top: 8, right: 12, bottom: 2, left: -16 }}>
                              <defs>
                                <linearGradient id="fftFill" x1="0" y1="0" x2="0" y2="1">
                                  <stop offset="0%" stopColor="#42E6A0" stopOpacity={0.5} />
                                  <stop offset="100%" stopColor="#42E6A0" stopOpacity={0.02} />
                                </linearGradient>
                              </defs>
                              <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} />
                              <XAxis
                                dataKey="f"
                                type="number"
                                domain={[0, 10]}
                                tickCount={6}
                                tick={AXIS_TICK}
                                axisLine={AXIS_LINE}
                                tickLine={false}
                                tickFormatter={(v) => Number(v).toFixed(0)}
                              />
                              <YAxis domain={[0, 1]} tick={AXIS_TICK} axisLine={false} tickLine={false} width={40} />
                              <Tooltip
                                contentStyle={TOOLTIP_STYLE}
                                labelStyle={TOOLTIP_LABEL_STYLE}
                                itemStyle={TOOLTIP_ITEM_STYLE}
                                cursor={{ stroke: 'rgba(145,217,178,0.25)' }}
                                formatter={(v) => [Number(v).toFixed(3), 'Magnitude']}
                                labelFormatter={(v) => `${Number(v).toFixed(2)} MHz`}
                              />
                              <Area type="monotone" dataKey="m" stroke="#42E6A0" strokeWidth={1.7} fill="url(#fftFill)" isAnimationActive={false} />
                            </AreaChart>
                          </ResponsiveContainer>
                        </div>
                        <div className="mt-1.5 text-right font-mono text-[10px] text-muted">frequency (MHz) · synthetic</div>
                      </div>
                      <div>
                        <div className="mb-2 flex items-center justify-between">
                          <span className="label-caps">Wavelet scalogram</span>
                          <span className="text-[10px] text-muted">Mexican hat · 18 scales</span>
                        </div>
                        <Scalogram rows={dataset.scalogram} height={218} ariaLabel="Synthetic wavelet scalogram for the selected event" />
                      </div>
                    </div>
                  )}

                  {activeStage === 3 && (
                    <div className="space-y-4">
                      <div className="grid gap-3 sm:grid-cols-2">
                        {classScores.map((s) => (
                          <div key={s.cls} className="rounded-xl border border-[#91d9b2]/12 bg-[#07100b]/70 p-4">
                            <div className="flex items-center justify-between gap-2">
                              <span className="flex items-center gap-2 text-[12.5px] font-medium text-ivory">
                                <span className="h-2 w-2 rounded-full" style={{ background: classColor(s.cls) }} />
                                {s.cls}
                              </span>
                              <span className="num font-mono text-[13px] font-semibold" style={{ color: classColor(s.cls) }}>
                                {(s.score * 100).toFixed(1)}%
                              </span>
                            </div>
                            <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-[#0a130e]">
                              <div
                                className="h-full rounded-full"
                                style={{
                                  width: `${Math.max(2, s.score * 100)}%`,
                                  background: `linear-gradient(90deg, ${classColor(s.cls)}77, ${classColor(s.cls)})`,
                                }}
                              />
                            </div>
                            <div className="mt-1.5 text-[10px] uppercase tracking-[0.12em] text-muted">
                              {s.cls === event.defectClass ? 'Top class · illustrative score' : 'Illustrative score'}
                            </div>
                          </div>
                        ))}
                      </div>
                      <SyntheticNote tone="amber">
                        These class scores are illustrative numbers derived from the selected synthetic event ({event.id} ·{' '}
                        {event.defectClass}). They are not softmax output from a trained network.
                      </SyntheticNote>
                    </div>
                  )}
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#91d9b2]/10 pt-4 text-[11px] text-muted">
                  <span className="label-caps text-champagne/90">Provenance</span>
                  <span>{stages[activeStage]?.provenance}</span>
                </div>
              </section>

              {/* Conceptual CNN workflow */}
              <section className="panel p-5 sm:p-6">
                <SectionTitle
                  eyebrow="Conceptual architecture"
                  title="1D-CNN classification workflow"
                  right={<span className="chip border-champagne/30 text-champagne">Conceptual · not trained</span>}
                />
                <div className="no-scrollbar flex gap-2 overflow-x-auto pb-2">
                  {CNN_BLOCKS.map((b, i) => (
                    <div key={b.name} className="flex shrink-0 items-center gap-2">
                      <div className="min-w-[124px] rounded-lg border border-[#91d9b2]/15 bg-[#0a130e]/75 px-3.5 py-3">
                        <div className="label-caps text-emerald-bright/80">Layer {String(i + 1).padStart(2, '0')}</div>
                        <div className="mt-1 text-[12.5px] font-semibold text-ivory">{b.name}</div>
                        <div className="mt-0.5 font-mono text-[10px] text-muted">{b.detail}</div>
                      </div>
                      {i < CNN_BLOCKS.length - 1 && <ArrowRight size={13} className="shrink-0 text-champagne/70" />}
                    </div>
                  ))}
                </div>
                <p className="mt-3 text-[11.5px] leading-relaxed text-muted">
                  The blocks describe a standard 1D-CNN pattern for demonstration. This prototype contains no weights, training run,
                  validation split or accuracy result. A future backend could implement this network in TensorFlow.
                </p>
              </section>
            </div>

            {/* Provenance sidebar */}
            <aside className="lg:col-span-4">
              <div className="panel space-y-4 p-5 lg:sticky lg:top-20">
                <div>
                  <div className="label-caps text-emerald-bright/85">Synthetic result provenance</div>
                  <h2 className="mt-1.5 font-display text-lg font-semibold text-ivory">Where this preview comes from</h2>
                </div>

                <label className="block">
                  <span className="label-caps">Synthetic event</span>
                  <select
                    value={event.id}
                    onChange={(e) => setEventId(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-[#91d9b2]/20 bg-[#07100b] px-3 py-2 text-[12.5px] text-ivory outline-none"
                  >
                    {events.map((e) => (
                      <option key={e.id} value={e.id}>
                        {e.id} · {e.chainageLabel} · {e.defectClass}
                      </option>
                    ))}
                  </select>
                </label>

                <div className="rounded-xl border border-[#91d9b2]/12 bg-[#0a130e]/60 px-3.5 py-1">
                  <KeyValue k="Input modality" v={`${event.modality} · ${event.modality === 'UT' ? 'ultrasonic' : 'magnetic flux'}`} />
                  <KeyValue k="Processing stage" v={`Stage ${stages[activeStage]?.index} · ${stages[activeStage]?.title}`} />
                  <KeyValue k="Displayed class" v={event.defectClass} accent={classColor(event.defectClass)} />
                  <KeyValue k="Confidence (illustrative)" v={`${(event.confidence * 100).toFixed(0)}%`} />
                  <KeyValue k="Model status" v="Not trained · not deployed" accent="#EBA43B" />
                </div>

                <div>
                  <div className="label-caps mb-1.5">What the classification means</div>
                  <p className="rounded-lg border border-[#91d9b2]/12 bg-[#0c1a12]/70 px-3 py-2.5 text-[12px] leading-relaxed text-green-soft/90">
                    {CLASS_DESCRIPTIONS[event.defectClass]}
                  </p>
                </div>

                <SyntheticNote tone="amber">
                  This page explains a conceptual pipeline. The frontend has no backend, no dataset upload endpoint and no trained
                  model. See <span className="font-medium text-ivory">About → Future integration</span> for the planned FastAPI contract.
                </SyntheticNote>
              </div>
            </aside>
          </div>
        </>
      )}
    </Page>
  );
}
