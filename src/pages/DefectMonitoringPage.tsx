import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Crosshair, GitCompare, MapPin, TrainFront } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Page } from '../components/common/Page';
import {
  EmptyState,
  ErrorState,
  KeyValue,
  LoadingBlock,
  PageHeader,
  SectionTitle,
  SyntheticNote,
} from '../components/common/Ui';
import { RailCutaway } from '../components/charts/RailCutaway';
import { MiniSignal } from '../components/charts/SignalCharts';
import {
  AXIS_LINE,
  AXIS_TICK,
  BAR_CURSOR,
  GRID_STROKE,
  TOOLTIP_ITEM_STYLE,
  TOOLTIP_LABEL_STYLE,
  TOOLTIP_STYLE,
} from '../components/charts/chartTheme';
import { useServiceQuery } from '../hooks/useServiceQuery';
import { getInspectionEvents } from '../services/inspectionService';
import { getSignalData } from '../services/signalService';
import { getTrackSections } from '../services/maintenanceService';
import type { Condition, DefectClass, InspectionEvent, RailSide, Severity } from '../types';
import {
  CLASS_DESCRIPTIONS,
  CORRIDOR_LENGTH_M,
  formatChainage,
} from '../data/demoRailway';
import { DEFECT_CLASSES } from '../data/demoDefects';
import { classColor, priorityColor, priorityLabel, severityColor } from '../utils/format';
import { useSimulationStore } from '../store/simulationStore';

const CLASS_ORDER: Record<DefectClass, number> = {
  'Healthy Rail': 0,
  'Normal Weld': 1,
  'Subsurface Void': 2,
  'Surface Spalling': 3,
};

const CLASS_META: Record<DefectClass, { tagline: string; modality: string }> = {
  'Healthy Rail': { tagline: 'No indication above the demo threshold', modality: 'UT baseline' },
  'Normal Weld': { tagline: 'Thermite weld with acceptable signature', modality: 'UT / MFL' },
  'Subsurface Void': { tagline: 'Internal cavity or fatigue indication', modality: 'UT primary' },
  'Surface Spalling': { tagline: 'Railhead surface flaking', modality: 'MFL primary' },
};

const SEVERITY_RANK: Record<Severity, number> = { None: 0, Low: 1, Moderate: 2, High: 3, Critical: 4 };
const SEVERITY_WEIGHT: Record<Severity, number> = { None: 0.16, Low: 0.32, Moderate: 0.55, High: 0.8, Critical: 1 };

const CONDITION_COLOR: Record<Condition, string> = {
  healthy: '#20C982',
  warning: '#EBA43B',
  critical: '#EA514A',
};

const HEAT_CELLS = 32;
const CELL_M = CORRIDOR_LENGTH_M / HEAT_CELLS;

function worstEvent(events: InspectionEvent[]): InspectionEvent | null {
  return events.reduce<InspectionEvent | null>((acc, e) => (!acc || SEVERITY_RANK[e.severity] > SEVERITY_RANK[acc.severity] ? e : acc), null);
}

/**
 * Defect Monitoring — four exact classification labels, interactive cutaways,
 * rail-side filtering, chainage heatmap, risk distribution and event timeline.
 */
export default function DefectMonitoringPage() {
  const navigate = useNavigate();
  const [activeClass, setActiveClass] = useState<DefectClass>('Subsurface Void');
  const [railFilter, setRailFilter] = useState<'ALL' | RailSide>('ALL');

  const eventsQ = useServiceQuery(getInspectionEvents);
  const signalsQ = useServiceQuery(getSignalData);
  const sectionsQ = useServiceQuery(getTrackSections);

  const events = eventsQ.data ?? [];
  const signals = signalsQ.data ?? [];
  const sections = sectionsQ.data ?? [];

  const focusDefect = useSimulationStore((s) => s.focusDefect);
  const focusChainage = useSimulationStore((s) => s.focusChainage);
  const setCompareEnabled = useSimulationStore((s) => s.setCompareEnabled);
  const progress = useSimulationStore((s) => s.progress);

  const filtered = useMemo(
    () => events.filter((e) => railFilter === 'ALL' || e.railSide === railFilter),
    [events, railFilter],
  );
  const sorted = useMemo(() => [...filtered].sort((a, b) => a.chainageM - b.chainageM), [filtered]);

  const classEvent = useMemo(
    () => events.find((e) => e.defectClass === activeClass) ?? null,
    [events, activeClass],
  );
  const classDataset = signals.find((s) => s.defectId === classEvent?.id) ?? null;
  const classEvents = sorted.filter((e) => e.defectClass === activeClass);

  const pieData = useMemo(
    () =>
      DEFECT_CLASSES.map((cls) => ({
        name: cls,
        value: filtered.filter((e) => e.defectClass === cls).length,
        color: classColor(cls),
      })),
    [filtered],
  );

  const barData = useMemo(
    () => sections.map((s) => ({ name: s.id, risk: s.riskScore, condition: s.condition, label: s.label })),
    [sections],
  );

  const heatCells = useMemo(
    () =>
      Array.from({ length: HEAT_CELLS }, (_, i) => {
        const startM = i * CELL_M;
        const endM = startM + CELL_M;
        const inside = events.filter((e) => (railFilter === 'ALL' || e.railSide === railFilter) && e.chainageM >= startM && e.chainageM < endM);
        const worst = worstEvent(inside);
        return {
          i,
          startM,
          endM,
          worst,
          weight: worst ? SEVERITY_WEIGHT[worst.severity] : 0.14,
          color: worst ? classColor(worst.defectClass) : '#20C982',
        };
      }),
    [events, railFilter],
  );

  const goDefect = (id: string) => {
    focusDefect(id);
    navigate('/twin');
  };
  const goChainage = (u: number) => {
    focusChainage(u);
    navigate('/twin');
  };

  const loading = eventsQ.loading || signalsQ.loading || sectionsQ.loading;
  const error = eventsQ.error || signalsQ.error || sectionsQ.error;

  return (
    <Page>
      <PageHeader
        index="04"
        title="Defect Monitoring"
        subtitle="The four exact TrackSense classification labels, each with an explanatory rail cutaway. Filter by rail side, scan the chainage heatmap, read the illustrative risk distribution and jump straight to any synthetic event in the Digital Twin."
        actions={
          <>
            <button
              type="button"
              onClick={() => {
                setCompareEnabled(true);
                navigate('/signals');
              }}
              className="btn btn-gold text-xs"
            >
              <GitCompare size={14} /> Compare Defects
            </button>
            <button type="button" onClick={() => goChainage(0.0)} className="btn btn-ghost text-xs">
              <Crosshair size={14} /> Focus corridor start
            </button>
          </>
        }
      />

      {loading && <LoadingBlock label="Loading synthetic defect monitoring data…" rows={5} />}
      {error && <ErrorState message={error} />}

      {!loading && !error && (
        <>
          {/* Four classes */}
          <section>
            <SectionTitle
              eyebrow="Classification labels"
              title="Four classes, one consistent colour language"
              right={<span className="chip hidden sm:inline-flex">Select a class to inspect</span>}
            />
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4" role="tablist" aria-label="Defect classification classes">
              {DEFECT_CLASSES.map((cls) => {
                const active = cls === activeClass;
                const color = classColor(cls);
                const count = events.filter((e) => e.defectClass === cls).length;
                return (
                  <button
                    key={cls}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveClass(cls)}
                    className={`group relative overflow-hidden rounded-2xl border p-4 text-left transition-all duration-200 ${
                      active
                        ? 'border-[#91d9b2]/45 bg-gradient-to-b from-[#14271c]/90 to-[#0a130e]/90 shadow-glow'
                        : 'border-[#91d9b2]/12 bg-[#0a130e]/60 hover:border-[#91d9b2]/30 hover:bg-[#14271c]/60'
                    }`}
                    style={active ? { borderColor: `${color}77` } : undefined}
                  >
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-2 text-[12.5px] font-semibold" style={{ color }}>
                        <span className="h-2 w-2 rounded-full" style={{ background: color }} />
                        {cls}
                      </span>
                      <span className="num font-mono text-[10px] text-muted">{count} event{count === 1 ? '' : 's'}</span>
                    </div>
                    <div className="pointer-events-none mx-auto mt-1 max-w-[220px]">
                      <RailCutaway cls={cls} compact />
                    </div>
                    <div className="mt-1 text-center text-[11.5px] leading-snug text-muted">{CLASS_META[cls].tagline}</div>
                    {active && <span className="absolute inset-x-5 bottom-0 h-0.5 rounded-full" style={{ background: color }} />}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Selected class detail */}
          <section className="panel mt-6 grid gap-6 p-5 sm:p-6 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-[#91d9b2]/12 bg-[#07100b]/70 p-3">
                <RailCutaway cls={activeClass} />
              </div>
              <p className="mt-2 text-center text-[10px] uppercase tracking-[0.16em] text-muted">
                Conceptual cutaway · not a validated physical simulation
              </p>
            </div>
            <div className="lg:col-span-7">
              <div className="label-caps" style={{ color: classColor(activeClass) }}>
                Classification detail · {CLASS_META[activeClass].modality}
              </div>
              <h2 className="mt-1.5 font-display text-2xl font-semibold" style={{ color: classColor(activeClass) }}>
                {activeClass}
              </h2>
              <p className="mt-3 max-w-2xl text-[13.5px] leading-relaxed text-green-soft/90">{CLASS_DESCRIPTIONS[activeClass]}</p>

              <div className="mt-5 grid gap-4 md:grid-cols-2">
                <div className="rounded-xl border border-[#91d9b2]/12 bg-[#0a130e]/60 p-4">
                  <div className="label-caps mb-2">Typical synthetic signal</div>
                  {classDataset ? (
                    <>
                      <MiniSignal
                        values={classEvent?.modality === 'UT' ? classDataset.processed.slice(0, 256) : classDataset.mfl}
                        color={classColor(activeClass)}
                        height={70}
                        ariaLabel={`Synthetic ${classEvent?.modality ?? ''} preview for ${activeClass}`}
                      />
                      <div className="mt-2.5 text-[11px] text-muted">
                        Preview from {classEvent?.id} · {classEvent?.modality} · synthetic and illustrative.
                      </div>
                    </>
                  ) : (
                    <div className="text-[12px] text-muted">No synthetic signal preview available.</div>
                  )}
                </div>
                <div className="rounded-xl border border-[#91d9b2]/12 bg-[#0a130e]/60 p-4">
                  <div className="label-caps mb-2">Synthetic events with this label</div>
                  {classEvents.length === 0 ? (
                    <div className="text-[12px] leading-relaxed text-muted">
                      No event with this label matches the current rail filter. Switch the filter to “All rails” to see all synthetic events.
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      {classEvents.map((e) => (
                        <button
                          key={e.id}
                          type="button"
                          onClick={() => goDefect(e.id)}
                          className="flex w-full items-center justify-between gap-2 rounded-lg border border-[#91d9b2]/12 bg-[#07100b]/70 px-3 py-2 text-left transition-colors hover:border-emerald-bright/40 hover:bg-[#14271c]/70"
                        >
                          <span className="font-mono text-[11.5px] text-ivory">{e.chainageLabel} · {e.railSide}</span>
                          <span className="flex items-center gap-1 text-[10.5px] font-medium text-emerald-bright">
                            Focus <ArrowRight size={11} />
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* Rail filter + chainage heatmap */}
          <section className="panel mt-6 p-5 sm:p-6">
            <SectionTitle
              eyebrow="Chainage heatmap"
              title="Synthetic condition along the 3.2 km corridor"
              right={
                <div className="flex items-center gap-1 rounded-lg border border-[#91d9b2]/12 bg-[#0a130e]/70 p-1" role="group" aria-label="Rail side filter">
                  {(['ALL', 'LEFT RAIL', 'RIGHT RAIL'] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setRailFilter(f)}
                      aria-pressed={railFilter === f}
                      className={`rounded-md px-2.5 py-1.5 text-[11px] font-medium transition-colors ${
                        railFilter === f ? 'bg-emerald/20 text-emerald-bright' : 'text-muted hover:text-ivory'
                      }`}
                    >
                      {f === 'ALL' ? 'All rails' : f === 'LEFT RAIL' ? 'Left rail' : 'Right rail'}
                    </button>
                  ))}
                </div>
              }
            />

            <div className="relative">
              <div className="grid grid-cols-16 gap-1 sm:grid-cols-32" style={{ gridTemplateColumns: `repeat(${HEAT_CELLS}, minmax(0, 1fr))` }}>
                {heatCells.map((c) => (
                  <button
                    key={c.i}
                    type="button"
                    onClick={() => goChainage(c.startM / CORRIDOR_LENGTH_M)}
                    title={`${formatChainage(c.startM)} – ${formatChainage(c.endM)} · ${c.worst ? `${c.worst.defectClass} (${c.worst.severity}) · ${c.worst.id}` : 'No synthetic event in this cell'}`}
                    aria-label={`Focus corridor cell ${formatChainage(c.startM)} to ${formatChainage(c.endM)}`}
                    className="group relative h-10 rounded-[4px] border border-transparent transition-all hover:scale-y-110 hover:border-ivory/50 focus-visible:scale-y-110 sm:h-12"
                    style={{
                      background: c.color,
                      opacity: 0.2 + c.weight * 0.75,
                      boxShadow: c.worst && SEVERITY_RANK[c.worst.severity] >= 2 ? `0 0 12px ${c.color}55` : undefined,
                    }}
                  />
                ))}
              </div>
              {/* current simulated train position */}
              <div
                className="pointer-events-none absolute -top-1.5 bottom-0 z-10 w-0.5 -translate-x-1/2 bg-ivory shadow-[0_0_10px_rgba(243,243,234,0.9)]"
                style={{ left: `${progress * 100}%` }}
                title="Last simulated train position"
              />
              <div className="mt-2 flex justify-between font-mono text-[10px] text-muted">
                <span>KM 0+000</span>
                <span className="hidden sm:inline">KM 0+800</span>
                <span>KM 1+600</span>
                <span className="hidden sm:inline">KM 2+400</span>
                <span>KM 3+200</span>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-[11px] text-muted">
              {DEFECT_CLASSES.map((cls) => (
                <span key={cls} className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-sm" style={{ background: classColor(cls) }} />
                  {cls}
                </span>
              ))}
              <span className="flex items-center gap-1.5">
                <span className="h-3 w-0.5 bg-ivory" /> Last simulated train position
              </span>
              <span className="ml-auto hidden items-center gap-1.5 sm:flex">
                <MapPin size={12} className="text-emerald-bright" /> Click any cell to focus that chainage in the Digital Twin
              </span>
            </div>
          </section>

          {/* Risk distribution + timeline */}
          <div className="mt-6 grid gap-5 lg:grid-cols-12">
            <section className="panel p-5 sm:p-6 lg:col-span-5">
              <SectionTitle eyebrow="Risk distribution" title="Synthetic events by classification" />
              <div className="h-[220px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={54}
                      outerRadius={86}
                      paddingAngle={3}
                      stroke="rgba(8,13,10,0.9)"
                      strokeWidth={2}
                      isAnimationActive={false}
                    >
                      {pieData.map((d) => (
                        <Cell key={d.name} fill={d.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={TOOLTIP_STYLE}
                      labelStyle={TOOLTIP_LABEL_STYLE}
                      itemStyle={TOOLTIP_ITEM_STYLE}
                      formatter={(v) => [`${v} synthetic event${Number(v) === 1 ? '' : 's'}`, 'Count']}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {pieData.map((d) => (
                  <div key={d.name} className="flex items-center justify-between gap-2 rounded-lg border border-[#91d9b2]/10 bg-[#0a130e]/60 px-3 py-2 text-[11.5px]">
                    <span className="flex items-center gap-2 text-muted">
                      <span className="h-2 w-2 rounded-full" style={{ background: d.color }} />
                      {d.name}
                    </span>
                    <span className="num font-mono text-ivory">{d.value}</span>
                  </div>
                ))}
              </div>
              <p className="mt-3 text-[10.5px] text-muted">
                {railFilter === 'ALL' ? 'All rails' : railFilter === 'LEFT RAIL' ? 'Left rail only' : 'Right rail only'} · illustrative
                distribution of the synthetic demo events.
              </p>
            </section>

            <section className="panel p-5 sm:p-6 lg:col-span-7">
              <SectionTitle
                eyebrow="Illustrative risk index"
                title="Risk-ranked corridor sections"
                right={<span className="chip border-champagne/30 text-champagne">Not a validated prediction</span>}
              />
              <div className="h-[250px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={barData} margin={{ top: 6, right: 8, left: -22, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} vertical={false} />
                    <XAxis dataKey="name" tick={AXIS_TICK} axisLine={AXIS_LINE} tickLine={false} interval={0} />
                    <YAxis domain={[0, 100]} tick={AXIS_TICK} axisLine={false} tickLine={false} width={40} />
                    <Tooltip
                      contentStyle={TOOLTIP_STYLE}
                      labelStyle={TOOLTIP_LABEL_STYLE}
                      itemStyle={TOOLTIP_ITEM_STYLE}
                      cursor={BAR_CURSOR}
                      formatter={(v) => [`${v} / 100 (illustrative)`, 'Risk index']}
                      labelFormatter={(label) => {
                        const row = barData.find((b) => b.name === String(label));
                        return row ? row.label : String(label);
                      }}
                    />
                    <Bar dataKey="risk" radius={[5, 5, 0, 0]} isAnimationActive={false} maxBarSize={38}>
                      {barData.map((b) => (
                        <Cell key={b.name} fill={CONDITION_COLOR[b.condition]} fillOpacity={0.85} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>
          </div>

          {/* Event timeline */}
          <section className="panel mt-6 p-5 sm:p-6">
            <SectionTitle
              eyebrow="Defect event timeline"
              title="Synthetic inspection events by chainage"
              right={
                <span className="hidden items-center gap-2 text-[10px] uppercase tracking-[0.14em] text-muted sm:flex">
                  <TrainFront size={12} className="text-emerald-bright" /> Click a row to focus in the Digital Twin
                </span>
              }
            />
            {sorted.length === 0 ? (
              <EmptyState
                title="No events for this rail side"
                body="Switch the rail filter to “All rails” to see all six synthetic inspection events."
              />
            ) : (
              <ol className="relative ml-2 space-y-2 border-l border-[#91d9b2]/15 pl-5">
                {sorted.map((e) => (
                  <li key={e.id} className="relative">
                    <span
                      className="absolute -left-[27px] top-4 h-3 w-3 rounded-full border-2 border-[#070d09]"
                      style={{ background: classColor(e.defectClass), boxShadow: `0 0 10px ${classColor(e.defectClass)}88` }}
                    />
                    <button
                      type="button"
                      onClick={() => goDefect(e.id)}
                      className="flex w-full flex-col gap-2 rounded-xl border border-[#91d9b2]/12 bg-[#0a130e]/55 px-4 py-3 text-left transition-all hover:border-emerald-bright/40 hover:bg-[#14271c]/70 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                          <span className="font-mono text-[12px] font-medium text-ivory">{e.chainageLabel}</span>
                          <span className="text-[11px] text-muted">{e.railSide}</span>
                          <span className="chip">{e.modality}</span>
                          <span className="text-[12px] font-semibold" style={{ color: classColor(e.defectClass) }}>
                            {e.defectClass}
                          </span>
                          <span className="text-[10.5px]" style={{ color: severityColor(e.severity) }}>
                            {e.severity}
                          </span>
                        </div>
                        <div className="mt-1 text-[11.5px] text-muted">
                          {e.action}
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <span
                          className="rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em]"
                          style={{ borderColor: `${priorityColor(e.priority)}66`, color: priorityColor(e.priority) }}
                        >
                          {priorityLabel(e.priority)}
                        </span>
                        <span className="flex items-center gap-1 text-[10.5px] font-medium text-emerald-bright">
                          Focus <ArrowRight size={11} />
                        </span>
                      </div>
                    </button>
                  </li>
                ))}
              </ol>
            )}
          </section>

          <div className="mt-5 grid gap-3 lg:grid-cols-2">
            <SyntheticNote tone="amber">
              Cutaways, chainage heatmap, risk bars and distributions are illustrative explanations built from synthetic demo
              events. They are not measurements, validated predictions or real asset conditions.
            </SyntheticNote>
            <SyntheticNote>
              Want to compare two events? Open <span className="text-ivory">Signal Analysis → Compare</span> for side-by-side
              classification, signal shape, modality, severity, chainage and recommended action.
            </SyntheticNote>
          </div>
        </>
      )}
    </Page>
  );
}
