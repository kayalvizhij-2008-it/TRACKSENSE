import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, GitCompare, TrainFront } from 'lucide-react';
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
import { getInspectionEvents } from '../services/inspectionService';
import { getSignalData } from '../services/signalService';
import type { DefectClass, InspectionEvent, Modality, SignalDataset } from '../types';
import { UT_TIME_MAX, MFL_POS_MAX } from '../data/demoSignals';
import { classColor, priorityLabel, severityColor } from '../utils/format';
import { useSimulationStore } from '../store/simulationStore';

const MODALITY_LABEL: Record<Modality, string> = {
  UT: 'UT · Ultrasonic',
  MFL: 'MFL · Magnetic flux',
};

const MFL_INTERPRETATION: { cls: DefectClass; text: string }[] = [
  { cls: 'Healthy Rail', text: 'Smooth background field with only a small lift-off ripple.' },
  { cls: 'Normal Weld', text: 'Narrow, low-amplitude double ripple from weld geometry.' },
  { cls: 'Subsurface Void', text: 'Weak flux change — MFL is surface-biased and UT is the primary method here.' },
  { cls: 'Surface Spalling', text: 'Wide bipolar leakage anomaly with a trailing lobe from the spalled band.' },
];

function DatasetChip({ d, event }: { d: SignalDataset; event: InspectionEvent }) {
  return (
    <span className="flex items-center gap-1.5 text-[11px] text-muted">
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: classColor(event.defectClass) }} />
      <span className="font-mono text-ivory">{event.id}</span>
      <span>· {d.id}</span>
    </span>
  );
}

/**
 * Signal Analysis — premium technical view of synthetic UT and MFL signals.
 * All waveforms, spectra and scalograms are generated locally and labelled
 * simulated.
 */
export default function SignalAnalysisPage() {
  const navigate = useNavigate();
  const initialId = useSimulationStore.getState().selectedDefectId ?? 'TS-005';
  const [selectedId, setSelectedId] = useState(initialId);
  const [modality, setModality] = useState<Modality>('UT');
  const [compareA, setCompareA] = useState('TS-005');
  const [compareB, setCompareB] = useState('TS-006');

  const compareEnabled = useSimulationStore((s) => s.compareEnabled);
  const setCompareEnabled = useSimulationStore((s) => s.setCompareEnabled);
  const focusDefect = useSimulationStore((s) => s.focusDefect);
  const selectedFromStore = useSimulationStore((s) => s.selectedDefectId);

  const eventsQ = useServiceQuery(getInspectionEvents);
  const signalsQ = useServiceQuery(getSignalData);
  const events = eventsQ.data ?? [];
  const signals = signalsQ.data ?? [];

  const event = events.find((e) => e.id === selectedId) ?? events[0] ?? null;
  const dataset = signals.find((s) => s.defectId === event?.id) ?? signals[0] ?? null;

  const selectEvent = (id: string) => {
    setSelectedId(id);
    const ev = events.find((e) => e.id === id);
    if (ev) setModality(ev.modality);
  };

  // If the user came from a defect focus in the twin, follow that selection.
  useEffect(() => {
    if (selectedFromStore) {
      setSelectedId(selectedFromStore);
      const ev = events.find((e) => e.id === selectedFromStore);
      if (ev) setModality(ev.modality);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedFromStore]);

  const fftData = useMemo(
    () => (dataset ? dataset.fftFreqMHz.map((f, i) => ({ f, m: dataset.fftMagnitude[i] })) : []),
    [dataset],
  );

  const utRoi = useMemo(
    () => (dataset ? dataset.roi.map((r) => ({ label: r.label, from: r.from, to: r.to })) : []),
    [dataset],
  );

  const mflRoi = useMemo(() => {
    if (!dataset) return [];
    const n = dataset.mfl.length;
    return [{ label: 'Synthetic anomaly window', from: Math.round(n * 0.4), to: Math.round(n * 0.76) }];
  }, [dataset]);

  const mflDiff = useMemo(() => {
    if (!dataset) return [];
    const out: number[] = [];
    for (let i = 0; i < dataset.mfl.length; i++) {
      const prev = dataset.mfl[i - 1] ?? dataset.mfl[i];
      out.push((dataset.mfl[i] - prev) * 3.4);
    }
    const max = Math.max(...out.map((v) => Math.abs(v)), 1e-6);
    return out.map((v) => v / max);
  }, [dataset]);

  const compareEventA = events.find((e) => e.id === compareA) ?? null;
  const compareEventB = events.find((e) => e.id === compareB) ?? null;
  const compareSigA = signals.find((s) => s.defectId === compareA) ?? null;
  const compareSigB = signals.find((s) => s.defectId === compareB) ?? null;

  const loading = eventsQ.loading || signalsQ.loading;
  const error = eventsQ.error || signalsQ.error;

  return (
    <Page>
      <PageHeader
        index="05"
        title="Signal Analysis"
        subtitle="Inspect synthetic ultrasonic and magnetic flux leakage signals: raw and processed A-scans, FFT spectrum, wavelet scalogram, leakage traces and a side-by-side defect comparison. Every trace is simulated and illustrative."
        actions={
          <>
            <button
              type="button"
              onClick={() => setCompareEnabled(!compareEnabled)}
              aria-pressed={compareEnabled}
              className={`btn text-xs ${compareEnabled ? 'btn-primary' : 'btn-gold'}`}
            >
              <GitCompare size={14} /> {compareEnabled ? 'Comparison on' : 'Compare defects'}
            </button>
            <button
              type="button"
              onClick={() => {
                if (event) {
                  focusDefect(event.id);
                  navigate('/twin');
                }
              }}
              className="btn btn-ghost text-xs"
            >
              <TrainFront size={14} /> Focus in Digital Twin
            </button>
          </>
        }
      />

      {loading && <LoadingBlock label="Computing synthetic signal datasets…" rows={5} />}
      {error && <ErrorState message={error} />}

      {!loading && !error && event && dataset && (
        <>
          {/* Toolbar: modality + event */}
          <section className="panel mb-5 flex flex-col gap-4 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-1 rounded-xl border border-[#91d9b2]/12 bg-[#0a130e]/70 p-1" role="tablist" aria-label="Signal modality">
                {(['UT', 'MFL'] as Modality[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    role="tab"
                    aria-selected={modality === m}
                    onClick={() => setModality(m)}
                    className={`flex items-center gap-2 rounded-lg px-3.5 py-2 text-[12px] font-medium transition-colors ${
                      modality === m ? 'bg-emerald/20 text-emerald-bright' : 'text-muted hover:text-ivory'
                    }`}
                  >
                    <span className={`h-1.5 w-1.5 rounded-full ${m === 'UT' ? 'bg-emerald-bright' : 'bg-champagne'}`} />
                    {MODALITY_LABEL[m]}
                  </button>
                ))}
              </div>
              <label className="flex items-center gap-2 text-[11px] text-muted">
                <span className="label-caps">Dataset</span>
                <select
                  value={event.id}
                  onChange={(e) => selectEvent(e.target.value)}
                  className="rounded-lg border border-[#91d9b2]/20 bg-[#07100b] px-3 py-2 text-[12px] text-ivory outline-none"
                >
                  {events.map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.id} · {e.chainageLabel} · {e.defectClass}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="chip border-champagne/30 text-champagne">Simulated signal data</span>
              <span className="chip font-mono">{dataset.id}</span>
              <span className="chip" style={{ borderColor: `${classColor(event.defectClass)}55`, color: classColor(event.defectClass) }}>
                {event.defectClass}
              </span>
            </div>
          </section>

          {/* Defect comparison mode */}
          {compareEnabled && compareEventA && compareEventB && compareSigA && compareSigB && (
            <section className="panel mb-5 border-champagne/25 p-5 sm:p-6">
              <SectionTitle
                eyebrow="Defect comparison mode"
                title="Side-by-side synthetic event comparison"
                right={<span className="chip border-champagne/30 text-champagne">Illustrative comparison</span>}
              />
              <div className="mb-4 grid gap-3 sm:grid-cols-2">
                {[
                  { label: 'Defect A', value: compareA, set: setCompareA },
                  { label: 'Defect B', value: compareB, set: setCompareB },
                ].map((sel) => (
                  <label key={sel.label} className="flex items-center gap-2 text-[11px] text-muted">
                    <span className="label-caps w-16">{sel.label}</span>
                    <select
                      value={sel.value}
                      onChange={(e) => sel.set(e.target.value)}
                      className="flex-1 rounded-lg border border-[#91d9b2]/20 bg-[#07100b] px-3 py-2 text-[12px] text-ivory outline-none"
                    >
                      {events.map((e) => (
                        <option key={e.id} value={e.id}>
                          {e.id} · {e.chainageLabel} · {e.defectClass}
                        </option>
                      ))}
                    </select>
                  </label>
                ))}
              </div>

              <div className="grid gap-4 lg:grid-cols-2">
                {[
                  { ev: compareEventA, sig: compareSigA, tag: 'A' },
                  { ev: compareEventB, sig: compareSigB, tag: 'B' },
                ].map(({ ev, sig, tag }) => {
                  const color = classColor(ev.defectClass);
                  const values = ev.modality === 'UT' ? sig.processed : sig.mfl;
                  return (
                    <div key={tag} className="rounded-xl border border-[#91d9b2]/12 bg-[#07100b]/70 p-4" style={{ borderColor: `${color}44` }}>
                      <div className="flex items-center justify-between gap-2">
                        <span className="flex items-center gap-2 font-display text-[15px] font-semibold" style={{ color }}>
                          <span className="flex h-5 w-5 items-center justify-center rounded-md border border-current text-[10px]">{tag}</span>
                          {ev.defectClass}
                        </span>
                        <span className="chip font-mono">{ev.id}</span>
                      </div>
                      <div className="mt-2 font-mono text-[11.5px] text-green-soft">
                        {ev.chainageLabel} · {ev.railSide}
                      </div>
                      <div className="mt-3">
                        <div className="mb-1.5 flex items-center justify-between">
                          <span className="label-caps">Signal shape · synthetic {ev.modality}</span>
                          <span className="text-[10px] text-muted">illustrative</span>
                        </div>
                        <MiniSignal
                          values={ev.modality === 'UT' ? values.slice(0, 256) : values}
                          color={ev.modality === 'UT' ? '#42E6A0' : '#C6AD78'}
                          height={74}
                          ariaLabel={`Synthetic ${ev.modality} shape for ${ev.id}`}
                        />
                      </div>
                      <div className="mt-3 grid gap-x-5 sm:grid-cols-2">
                        <div>
                          <KeyValue k="Modality" v={MODALITY_LABEL[ev.modality]} />
                          <KeyValue k="Severity" v={ev.severity} accent={severityColor(ev.severity)} />
                          <KeyValue k="Confidence" v={`${(ev.confidence * 100).toFixed(0)}% (illustrative)`} />
                        </div>
                        <div>
                          <KeyValue k="Priority" v={priorityLabel(ev.priority)} />
                          <KeyValue k="Depth / length" v={`${ev.depthMm.toFixed(1)} / ${ev.lengthMm} mm`} />
                          <KeyValue k="Rail side" v={ev.railSide} />
                        </div>
                      </div>
                      <div className="mt-2">
                        <div className="label-caps mb-1">Recommended action</div>
                        <p className="rounded-lg border border-[#91d9b2]/12 bg-[#0a130e]/70 px-3 py-2 text-[11.5px] leading-relaxed text-green-soft/90">
                          {ev.action}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
              <p className="mt-3 text-[11px] leading-relaxed text-muted">
                Comparison shows two synthetic events. Differences in shape and scores are designed for explanation only and do not
                represent measured signal behaviour or model discrimination.
              </p>
            </section>
          )}

          <div className="grid gap-5 lg:grid-cols-12">
            <div className="space-y-5 lg:col-span-8">
              {modality === 'UT' ? (
                <>
                  <section className="panel p-5">
                    <SectionTitle eyebrow="Raw input" title="Raw ultrasonic A-scan" right={<span className="chip">512 samples · illustrative</span>} />
                    <WaveformChart
                      values={dataset.raw}
                      color="#91D9B2"
                      xMax={UT_TIME_MAX}
                      xUnit="time (µs) · synthetic sample rate 20 MHz equivalent"
                      height={210}
                      ariaLabel="Raw synthetic ultrasonic A-scan with initial pulse, echoes and noise"
                    />
                    <p className="mt-2 text-[11.5px] leading-relaxed text-muted">
                      The raw trace contains the initial pulse, grain noise, an indication echo and the back-wall echo. Amplitudes are
                      arbitrary and generated in the browser.
                    </p>
                  </section>

                  <section className="panel p-5">
                    <SectionTitle
                      eyebrow="Processed signal"
                      title="Processed ultrasonic waveform"
                      right={<span className="chip border-emerald-bright/30 text-emerald-bright">7-tap smooth · soft gate · normalised</span>}
                    />
                    <WaveformChart
                      values={dataset.processed}
                      color="#42E6A0"
                      xMax={UT_TIME_MAX}
                      xUnit="time (µs) · regions of interest highlighted"
                      roi={utRoi}
                      height={220}
                      ariaLabel="Processed synthetic ultrasonic waveform with highlighted regions of interest"
                    />
                    <div className="mt-3 flex flex-wrap gap-2">
                      {dataset.roi.map((r) => (
                        <span key={r.label} className="chip border-champagne/30 text-champagne">
                          ROI · {r.label}
                        </span>
                      ))}
                    </div>
                  </section>

                  <div className="grid gap-5 xl:grid-cols-2">
                    <section className="panel p-5">
                      <SectionTitle eyebrow="Frequency domain" title="FFT frequency spectrum" right={<span className="chip">Hann · 256 pt</span>} />
                      <div className="h-[230px] rounded-lg border border-[#91d9b2]/12 bg-[#07100b] p-2">
                        <ResponsiveContainer width="100%" height="100%">
                          <AreaChart data={fftData} margin={{ top: 8, right: 12, bottom: 2, left: -16 }}>
                            <defs>
                              <linearGradient id="sigFftFill" x1="0" y1="0" x2="0" y2="1">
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
                              formatter={(v) => [Number(v).toFixed(3), 'Magnitude (a.u.)']}
                              labelFormatter={(v) => `${Number(v).toFixed(2)} MHz`}
                            />
                            <Area type="monotone" dataKey="m" stroke="#42E6A0" strokeWidth={1.7} fill="url(#sigFftFill)" isAnimationActive={false} />
                          </AreaChart>
                        </ResponsiveContainer>
                      </div>
                      <div className="mt-1.5 text-right font-mono text-[10px] text-muted">frequency (MHz, synthetic) · normalised magnitude</div>
                    </section>

                    <section className="panel p-5">
                      <SectionTitle eyebrow="Time–frequency" title="Wavelet scalogram" right={<span className="chip">Mexican hat · 18 scales</span>} />
                      <Scalogram rows={dataset.scalogram} height={230} ariaLabel={`Synthetic wavelet scalogram for ${event.id}`} />
                      <div className="mt-2.5 flex items-center justify-between font-mono text-[10px] text-muted">
                        <span>low energy</span>
                        <span className="flex items-center gap-1">
                          <span className="h-1.5 w-10 rounded-full bg-gradient-to-r from-[#0d3a27] via-[#20c982] to-[#c6ad78]" />
                          high energy
                        </span>
                      </div>
                    </section>
                  </div>
                </>
              ) : (
                <>
                  <section className="panel p-5">
                    <SectionTitle
                      eyebrow="Raw MFL channel"
                      title="Synthetic MFL leakage signal"
                      right={<span className="chip border-champagne/30 text-champagne">384 points · 2.0 m window</span>}
                    />
                    <WaveformChart
                      values={dataset.mfl}
                      color="#C6AD78"
                      xMax={MFL_POS_MAX}
                      xUnit="position along rail (m) · synthetic leakage amplitude"
                      roi={mflRoi}
                      height={230}
                      ariaLabel="Synthetic magnetic flux leakage signal with highlighted anomaly window"
                    />
                    <p className="mt-2 text-[11.5px] leading-relaxed text-muted">
                      The leakage channel combines a slow lift-off drift, a background field and a localised anomaly. The highlighted
                      window marks the illustrative anomaly region.
                    </p>
                  </section>

                  <div className="grid gap-5 xl:grid-cols-2">
                    <section className="panel p-5">
                      <SectionTitle eyebrow="Derived channel" title="Differential leakage response" right={<span className="chip">first difference</span>} />
                      <WaveformChart
                        values={mflDiff}
                        color="#42E6A0"
                        xMax={MFL_POS_MAX}
                        xUnit="position along rail (m) · synthetic"
                        height={190}
                        ariaLabel="Synthetic differential MFL response"
                      />
                      <p className="mt-2 text-[11.5px] leading-relaxed text-muted">
                        A first-difference view sharpens the two lobes of the leakage anomaly for explanation. It is not a
                        validated feature extraction result.
                      </p>
                    </section>

                    <section className="panel p-5">
                      <SectionTitle eyebrow="Interpretation guide" title="How to read the MFL trace" />
                      <ul className="space-y-3">
                        {MFL_INTERPRETATION.map((row) => (
                          <li key={row.cls} className="flex items-start gap-3">
                            <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full" style={{ background: classColor(row.cls) }} />
                            <div>
                              <div className="text-[12px] font-medium" style={{ color: classColor(row.cls) }}>
                                {row.cls}
                              </div>
                              <div className="text-[11.5px] leading-relaxed text-muted">{row.text}</div>
                            </div>
                          </li>
                        ))}
                      </ul>
                      <div className="mt-4">
                        <SyntheticNote>
                          MFL is surface-biased. These traces and descriptions explain the concept and are not measured data or a
                          validated physical simulation.
                        </SyntheticNote>
                      </div>
                    </section>
                  </div>
                </>
              )}

              <SyntheticNote tone="amber">
                All signals on this page are generated by a seeded synthetic generator in the browser. They are labelled simulated
                and illustrative. No real inspection data, trained classifier, or measured accuracy is shown.
              </SyntheticNote>
            </div>

            {/* Sidebar: dataset list + provenance */}
            <aside className="space-y-5 lg:col-span-4">
              <section className="panel p-5">
                <SectionTitle eyebrow="Signal datasets" title="Six synthetic datasets" />
                <div className="space-y-1.5">
                  {events.map((e) => {
                    const active = e.id === event.id;
                    return (
                      <button
                        key={e.id}
                        type="button"
                        onClick={() => selectEvent(e.id)}
                        aria-pressed={active}
                        className={`flex w-full items-center justify-between gap-2 rounded-lg border px-3 py-2.5 text-left transition-colors ${
                          active
                            ? 'border-emerald-bright/40 bg-emerald/10'
                            : 'border-[#91d9b2]/12 bg-[#0a130e]/55 hover:border-[#91d9b2]/30 hover:bg-[#14271c]/70'
                        }`}
                      >
                        <span className="min-w-0">
                          <span className="block font-mono text-[11.5px] text-ivory">{e.id} · {e.chainageLabel}</span>
                          <span className="block truncate text-[11px]" style={{ color: classColor(e.defectClass) }}>
                            {e.defectClass}
                          </span>
                        </span>
                        <span className="num shrink-0 font-mono text-[10px] text-muted">{e.confidence.toFixed(2)}</span>
                      </button>
                    );
                  })}
                </div>
              </section>

              <section className="panel p-5">
                <SectionTitle eyebrow="Provenance" title="Dataset details" />
                <div className="mb-3">
                  <DatasetChip d={dataset} event={event} />
                </div>
                <div className="rounded-xl border border-[#91d9b2]/12 bg-[#0a130e]/60 px-3.5 py-1">
                  <KeyValue k="Modality" v={MODALITY_LABEL[dataset.modality]} />
                  <KeyValue k="Classification" v={event.defectClass} accent={classColor(event.defectClass)} />
                  <KeyValue k="Chainage" v={`${event.chainageLabel} · ${event.railSide}`} />
                  <KeyValue k="UT samples" v="512" />
                  <KeyValue k="MFL points" v="384 (2.0 m)" />
                  <KeyValue k="Sample rate" v="20 MHz equivalent" />
                  <KeyValue k="Regions of interest" v={`${dataset.roi.length} (UT synthetic)`} />
                  <KeyValue k="Value type" v="Illustrative · synthetic" accent="#C6AD78" />
                </div>
                <p className="mt-3 text-[11.5px] leading-relaxed text-muted">{dataset.provenance}</p>
                <button
                  type="button"
                  onClick={() => {
                    focusDefect(event.id);
                    navigate('/twin');
                  }}
                  className="btn btn-ghost mt-4 w-full text-xs"
                >
                  Focus {event.id} in Digital Twin <ArrowRight size={13} />
                </button>
              </section>
            </aside>
          </div>
        </>
      )}
    </Page>
  );
}

