import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Download, ShieldAlert, TrainFront, Wrench } from 'lucide-react';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Page } from '../components/common/Page';
import {
  EmptyState,
  ErrorState,
  KeyValue,
  LoadingBlock,
  Metric,
  PageHeader,
  SectionTitle,
  SyntheticNote,
} from '../components/common/Ui';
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
import { getMaintenanceQueue, getTrackSections, getRiskTrend, getInspectionHistory, getDemoMetrics } from '../services/maintenanceService';
import { getInspectionEvents } from '../services/inspectionService';
import type { MaintenanceRecommendation, Priority } from '../types';
import { DEFECT_CLASSES } from '../data/demoDefects';
import { classColor, priorityColor, priorityLabel, severityColor } from '../utils/format';
import { useSimulationStore } from '../store/simulationStore';
import { downloadDemoReport } from '../utils/report';

const PRIORITIES: Priority[] = ['P1', 'P2', 'P3'];

const PRIORITY_DESC: Record<Priority, string> = {
  P1: 'Within 24 hours',
  P2: 'This week',
  P3: 'Next scheduled run',
};

/**
 * Predictive Maintenance — illustrative maintenance intelligence workspace.
 * Risk scores and trends are synthetic and are not validated predictions.
 */
export default function MaintenancePage() {
  const navigate = useNavigate();
  const [selectedRecId, setSelectedRecId] = useState<string | null>(null);
  const [reportMsg, setReportMsg] = useState<string | null>(null);

  const queueQ = useServiceQuery(getMaintenanceQueue);
  const sectionsQ = useServiceQuery(getTrackSections);
  const trendQ = useServiceQuery(getRiskTrend);
  const historyQ = useServiceQuery(getInspectionHistory);
  const metricsQ = useServiceQuery(getDemoMetrics);
  const eventsQ = useServiceQuery(getInspectionEvents);

  const queue = queueQ.data ?? [];
  const sections = sectionsQ.data ?? [];
  const trend = trendQ.data ?? [];
  const history = historyQ.data ?? [];
  const metrics = metricsQ.data;
  const events = eventsQ.data ?? [];

  const focusDefect = useSimulationStore((s) => s.focusDefect);
  const focusChainage = useSimulationStore((s) => s.focusChainage);

  const ranked = useMemo(
    () =>
      [...queue].sort((a, b) => {
        const order: Record<Priority, number> = { P1: 0, P2: 1, P3: 2 };
        return order[a.priority] - order[b.priority] || b.riskScore - a.riskScore;
      }),
    [queue],
  );
  const selected = ranked.find((r) => r.id === selectedRecId) ?? null;
  const selectedEvent = selected ? events.find((e) => e.id === selected.defectId) ?? null : null;

  const counts = useMemo(
    () => ({
      P1: queue.filter((q) => q.priority === 'P1').length,
      P2: queue.filter((q) => q.priority === 'P2').length,
      P3: queue.filter((q) => q.priority === 'P3').length,
    }),
    [queue],
  );

  const distribution = useMemo(
    () => DEFECT_CLASSES.map((cls) => ({ name: cls, count: events.filter((e) => e.defectClass === cls).length, color: classColor(cls) })),
    [events],
  );

  const meanRisk = sections.length ? Math.round(sections.reduce((a, s) => a + s.riskScore, 0) / sections.length) : 0;

  const goDefect = (id: string) => {
    focusDefect(id);
    navigate('/twin');
  };

  const handleDownload = () => {
    if (!metrics || events.length === 0) return;
    const filename = downloadDemoReport(events, queue, metrics);
    setReportMsg(`Downloaded ${filename}`);
    window.setTimeout(() => setReportMsg(null), 6000);
  };

  const loading = queueQ.loading || sectionsQ.loading || trendQ.loading || historyQ.loading || metricsQ.loading || eventsQ.loading;
  const error = queueQ.error || sectionsQ.error || trendQ.error || historyQ.error || metricsQ.error || eventsQ.error;

  return (
    <Page>
      <PageHeader
        index="06"
        title="Predictive Maintenance"
        subtitle="An illustrative maintenance workspace: risk-ranked sections, a P1 / P2 / P3 queue, recommended actions, simulated risk trends and a downloadable demo report. Risk scores are illustrative and not validated predictions."
        actions={
          <>
            <button
              type="button"
              onClick={handleDownload}
              disabled={!metrics || events.length === 0}
              className="btn btn-primary text-xs"
            >
              <Download size={14} /> Download demo report
            </button>
            <button type="button" onClick={() => goDefect(ranked[0]?.defectId ?? 'TS-005')} className="btn btn-ghost text-xs">
              <TrainFront size={14} /> Focus top priority in Twin
            </button>
          </>
        }
      />

      {loading && <LoadingBlock label="Loading synthetic maintenance data…" rows={5} />}
      {error && <ErrorState message={error} />}

      {!loading && !error && (
        <>
          {/* Priority summary strip */}
          <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
            {PRIORITIES.map((p) => (
              <div key={p} className="panel p-4" style={{ borderColor: `${priorityColor(p)}33` }}>
                <div className="flex items-center justify-between">
                  <span className="label-caps" style={{ color: priorityColor(p) }}>
                    {priorityLabel(p)}
                  </span>
                  <span className="h-2 w-2 rounded-full" style={{ background: priorityColor(p) }} />
                </div>
                <div className="num mt-2.5 font-display text-3xl font-semibold text-ivory">{counts[p]}</div>
                <div className="mt-1 text-[11px] text-muted">synthetic item{counts[p] === 1 ? '' : 's'} · {PRIORITY_DESC[p]}</div>
              </div>
            ))}
            <div className="panel p-4">
              <div className="label-caps text-green-soft">Corridor risk index</div>
              <div className="num mt-2.5 font-display text-3xl font-semibold text-ivory">
                {meanRisk}
                <span className="ml-1 text-sm font-medium text-muted">/ 100</span>
              </div>
              <div className="mt-1 text-[11px] text-muted">mean of {sections.length} illustrative section scores</div>
            </div>
            <div className="panel p-4">
              <div className="label-caps text-champagne">Synthetic events</div>
              <div className="num mt-2.5 font-display text-3xl font-semibold text-ivory">{events.length}</div>
              <div className="mt-1 text-[11px] text-muted">synthetic demo corridor · UT &amp; MFL</div>
            </div>
          </section>

          <div className="mt-6 grid gap-5 lg:grid-cols-12">
            {/* Priority queue */}
            <section className="space-y-5 lg:col-span-7">
              <div className="panel p-5 sm:p-6">
                <SectionTitle
                  eyebrow="Priority queue"
                  title="Risk-ranked maintenance items"
                  right={<span className="chip border-champagne/30 text-champagne">Illustrative scores</span>}
                />
                {ranked.length === 0 ? (
                  <EmptyState title="Queue is empty" body="No synthetic maintenance recommendations are available." icon={<Wrench size={22} />} />
                ) : (
                  <div className="space-y-2.5">
                    {ranked.map((rec) => {
                      const active = rec.id === selectedRecId;
                      const pColor = priorityColor(rec.priority);
                      return (
                        <div
                          key={rec.id}
                          className={`rounded-xl border transition-all ${
                            active ? 'border-emerald-bright/45 bg-emerald/10' : 'border-[#91d9b2]/12 bg-[#0a130e]/55 hover:border-[#91d9b2]/28'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => setSelectedRecId(active ? null : rec.id)}
                            aria-expanded={active}
                            className="w-full px-4 py-3.5 text-left"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-2">
                                <span
                                  className="rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em]"
                                  style={{ borderColor: `${pColor}66`, color: pColor }}
                                >
                                  {priorityLabel(rec.priority)}
                                </span>
                                <span className="font-mono text-[11.5px] text-green-soft">{rec.chainageLabel}</span>
                                <span className="text-[11px] text-muted">{rec.railSide}</span>
                                <span className="text-[12px] font-semibold" style={{ color: classColor(rec.defectClass) }}>
                                  {rec.defectClass}
                                </span>
                              </div>
                              <span className="num font-mono text-[11px] text-ivory">
                                risk {rec.riskScore}<span className="text-muted">/100</span>
                              </span>
                            </div>
                            <div className="mt-2 text-[13px] font-medium text-ivory">{rec.title}</div>
                            <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-[#07100b]">
                              <div
                                className="h-full rounded-full"
                                style={{ width: `${rec.riskScore}%`, background: `linear-gradient(90deg, ${pColor}88, ${pColor})` }}
                              />
                            </div>
                            <div className="mt-2.5 text-[11.5px] leading-relaxed text-muted">{rec.action}</div>
                          </button>

                          {active && (
                            <div className="border-t border-[#91d9b2]/10 px-4 pb-4 pt-3.5">
                              <div className="grid gap-4 md:grid-cols-2">
                                <div className="rounded-xl border border-[#91d9b2]/12 bg-[#07100b]/70 px-3.5 py-1">
                                  <KeyValue k="Item" v={`${rec.id} → ${rec.defectId}`} />
                                  <KeyValue k="Priority" v={priorityLabel(rec.priority)} accent={pColor} />
                                  <KeyValue k="Window" v={rec.windowLabel} />
                                  <KeyValue k="Risk index" v={`${rec.riskScore}/100 (illustrative)`} />
                                  {selectedEvent && <KeyValue k="Severity" v={selectedEvent.severity} accent={severityColor(selectedEvent.severity)} />}
                                  {selectedEvent && <KeyValue k="Confidence" v={`${(selectedEvent.confidence * 100).toFixed(0)}% (illustrative)`} />}
                                </div>
                                <div className="space-y-2.5">
                                  <div>
                                    <div className="label-caps mb-1">Why this item is ranked here</div>
                                    <p className="rounded-lg border border-[#91d9b2]/12 bg-[#07100b]/70 px-3 py-2 text-[11.5px] leading-relaxed text-muted">
                                      {rec.rationale}
                                    </p>
                                  </div>
                                  <div className="flex flex-wrap gap-2">
                                    <button type="button" onClick={() => goDefect(rec.defectId)} className="btn btn-primary px-3 py-1.5 text-[11.5px]">
                                      <TrainFront size={12} /> Focus in Digital Twin
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        focusDefect(rec.defectId);
                                        navigate('/signals');
                                      }}
                                      className="btn btn-ghost px-3 py-1.5 text-[11.5px]"
                                    >
                                      View signal <ArrowRight size={12} />
                                    </button>
                                  </div>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Risk trend */}
              <div className="panel p-5 sm:p-6">
                <SectionTitle
                  eyebrow="Simulated inspection history"
                  title="Illustrative corridor risk trend"
                  right={<span className="chip border-champagne/30 text-champagne">Not a validated forecast</span>}
                />
                <div className="h-[230px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={trend} margin={{ top: 8, right: 12, bottom: 0, left: -20 }}>
                      <defs>
                        <linearGradient id="riskFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#20C982" stopOpacity={0.42} />
                          <stop offset="100%" stopColor="#20C982" stopOpacity={0.02} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} vertical={false} />
                      <XAxis dataKey="run" tick={AXIS_TICK} axisLine={AXIS_LINE} tickLine={false} />
                      <YAxis domain={[0, 100]} tick={AXIS_TICK} axisLine={false} tickLine={false} width={40} />
                      <Tooltip
                        contentStyle={TOOLTIP_STYLE}
                        labelStyle={TOOLTIP_LABEL_STYLE}
                        itemStyle={TOOLTIP_ITEM_STYLE}
                        cursor={{ stroke: 'rgba(145,217,178,0.25)' }}
                        formatter={(v, name) => [name === 'corridorRisk' ? `${v} / 100 (illustrative)` : String(v), name === 'corridorRisk' ? 'Corridor risk' : String(name)]}
                      />
                      <Area type="monotone" dataKey="corridorRisk" name="corridorRisk" stroke="#42E6A0" strokeWidth={1.8} fill="url(#riskFill)" isAnimationActive={false} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
                <p className="mt-2 text-[11px] leading-relaxed text-muted">
                  Simulated run-over-run trend from synthetic inspection history. It does not forecast real asset degradation.
                </p>
              </div>
            </section>

            {/* Right column */}
            <aside className="space-y-5 lg:col-span-5">
              <div className="panel p-5">
                <SectionTitle eyebrow="Railway sections" title="Risk-ranked corridor sections" />
                <div className="space-y-2">
                  {[...sections]
                    .sort((a, b) => b.riskScore - a.riskScore)
                    .map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => {
                          focusChainage(s.startU);
                          navigate('/twin');
                        }}
                        title={`Focus ${s.label} in the Digital Twin`}
                        className="group w-full rounded-lg border border-[#91d9b2]/12 bg-[#0a130e]/55 px-3.5 py-2.5 text-left transition-colors hover:border-emerald-bright/40 hover:bg-[#14271c]/70"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="flex items-center gap-2 font-mono text-[11.5px] text-ivory">
                            <span className="text-muted">{s.id}</span>
                            {s.label}
                          </span>
                          <span className="num font-mono text-[11.5px]" style={{ color: classColor(s.condition === 'critical' ? 'Surface Spalling' : s.condition === 'warning' ? 'Subsurface Void' : 'Healthy Rail') }}>
                            {s.riskScore}/100
                          </span>
                        </div>
                        <div className="mt-2 h-1 overflow-hidden rounded-full bg-[#07100b]">
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${s.riskScore}%`,
                              background:
                                s.condition === 'critical' ? '#EA514A' : s.condition === 'warning' ? '#EBA43B' : '#20C982',
                            }}
                          />
                        </div>
                        <div className="mt-1.5 text-[10.5px] text-muted">{s.summary}</div>
                      </button>
                    ))}
                </div>
                <p className="mt-3 text-[10.5px] text-muted">Select a section to focus its chainage in the Digital Twin.</p>
              </div>

              <div className="panel p-5">
                <SectionTitle eyebrow="Synthetic event mix" title="Defect distribution" />
                <div className="h-[210px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={distribution} layout="vertical" margin={{ top: 4, right: 18, left: 8, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} horizontal={false} />
                      <XAxis type="number" allowDecimals={false} domain={[0, 3]} tick={AXIS_TICK} axisLine={AXIS_LINE} tickLine={false} />
                      <YAxis type="category" dataKey="name" width={104} tick={{ ...AXIS_TICK, fontSize: 9.5 }} axisLine={false} tickLine={false} />
                      <Tooltip
                        contentStyle={TOOLTIP_STYLE}
                        labelStyle={TOOLTIP_LABEL_STYLE}
                        itemStyle={TOOLTIP_ITEM_STYLE}
                        cursor={BAR_CURSOR}
                        formatter={(v) => [`${v} synthetic event${Number(v) === 1 ? '' : 's'}`, 'Count']}
                      />
                      <Bar dataKey="count" radius={[0, 5, 5, 0]} isAnimationActive={false} maxBarSize={22}>
                        {distribution.map((d) => (
                          <Cell key={d.name} fill={d.color} fillOpacity={0.85} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="panel p-5">
                <SectionTitle eyebrow="Report export" title="Demo inspection report" />
                <p className="text-[12px] leading-relaxed text-muted">
                  Downloads a self-contained HTML report with the demo inspection ID, all synthetic events, classifications, chainage,
                  priorities, recommended actions and a clear synthetic-data disclaimer.
                </p>
                <button
                  type="button"
                  onClick={handleDownload}
                  disabled={!metrics || events.length === 0}
                  className="btn btn-primary mt-4 w-full text-xs"
                >
                  <Download size={14} /> Download demo report
                </button>
                {reportMsg && (
                  <div className="mt-2.5 rounded-lg border border-emerald-bright/25 bg-emerald/10 px-3 py-2 text-[11px] text-emerald-bright" role="status">
                    {reportMsg}
                  </div>
                )}
              </div>
            </aside>
          </div>

          {/* Inspection history */}
          <section className="panel mt-6 overflow-hidden">
            <div className="px-5 pt-5 sm:px-6">
              <SectionTitle eyebrow="Inspection history" title="Simulated inspection runs" right={<span className="chip border-champagne/30 text-champagne">Synthetic runs</span>} />
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[620px] text-left text-[12px]">
                <thead>
                  <tr className="border-b border-[#91d9b2]/12 text-[10px] uppercase tracking-[0.14em] text-muted">
                    <th className="px-5 py-3 font-semibold sm:px-6">Run</th>
                    <th className="px-4 py-3 font-semibold">Date</th>
                    <th className="px-4 py-3 font-semibold">Method</th>
                    <th className="px-4 py-3 font-semibold">Coverage</th>
                    <th className="px-4 py-3 font-semibold">Flagged events</th>
                    <th className="px-5 py-3 font-semibold sm:px-6">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {history.map((row) => (
                    <tr key={row.id} className="border-b border-[#91d9b2]/8 last:border-b-0 hover:bg-[#14271c]/40">
                      <td className="px-5 py-3 font-mono text-[11.5px] text-ivory sm:px-6">{row.id}</td>
                      <td className="px-4 py-3 text-muted">{row.date}</td>
                      <td className="px-4 py-3 text-green-soft">{row.method}</td>
                      <td className="num px-4 py-3 font-mono text-ivory">{row.coverage}</td>
                      <td className="num px-4 py-3 font-mono text-ivory">{row.flagged}</td>
                      <td className="px-5 py-3 sm:px-6">
                        <span className="chip border-champagne/25 text-champagne">{row.status}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <div className="mt-5 grid gap-3 lg:grid-cols-2">
            <SyntheticNote tone="amber">
              <span className="inline-flex items-center gap-1.5 font-medium text-amber">
                <ShieldAlert size={13} /> Illustrative intelligence
              </span>
              <br />
              Priority, risk index, trend and section ranking are illustrative values computed from synthetic demo events. They are
              not validated predictions, reliability figures or real maintenance advice.
            </SyntheticNote>
            <SyntheticNote>
              Every maintenance item and section links back to the Digital Twin. Select an item, choose “Focus in Digital Twin”, and
              the camera flies to its synthetic defect location.
            </SyntheticNote>
          </div>
        </>
      )}
    </Page>
  );
}
