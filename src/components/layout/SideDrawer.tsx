import type { ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Crosshair, Layers, List, Info } from 'lucide-react';
import { useSimulationStore, type DrawerTab, type LayerKey } from '../../store/simulationStore';
import { useServiceQuery } from '../../hooks/useServiceQuery';
import { getInspectionEvents } from '../../services/inspectionService';
import { getSignalData } from '../../services/signalService';
import { getDemoMetrics } from '../../services/maintenanceService';
import type { InspectionEvent } from '../../types';
import {
  CLASS_DESCRIPTIONS,
  CLASS_COLORS,
  GAUGE_LABEL,
  PRIORITY_LABELS,
  mod1,
} from '../../data/demoRailway';
import {
  classColor,
  hexToRgb,
  priorityColor,
  priorityLabel,
  severityColor,
} from '../../utils/format';
import { Donut, MiniSignal } from '../charts/SignalCharts';
import { KeyValue, LoadingBlock, ToggleSwitch } from '../common/Ui';

const rgba = (hex: string, a: number) => `rgba(${hexToRgb(hex)}, ${a})`;

const TABS: { id: DrawerTab; label: string; icon: typeof Crosshair }[] = [
  { id: 'inspect', label: 'Inspect', icon: Crosshair },
  { id: 'events', label: 'Events', icon: List },
  { id: 'layers', label: 'Layers', icon: Layers },
];

const LAYER_ROWS: { key: LayerKey; label: string; hint: string }[] = [
  { key: 'ut', label: 'Ultrasonic waves', hint: 'UT wave rings, rail cutaway and A-scan panel' },
  { key: 'mfl', label: 'MFL field lines', hint: 'Magnetic flux arcs and anomaly highlight' },
  { key: 'scanBeam', label: 'Scan beam', hint: 'Moving inspection scan curtain' },
  { key: 'markers', label: 'Defect markers', hint: 'Clickable synthetic event markers' },
  { key: 'riskOverlay', label: 'Risk overlays', hint: 'Section condition ribbons along the corridor' },
  { key: 'chainagePosts', label: 'Chainage posts', hint: 'Clickable KM posts on the left side' },
  { key: 'particles', label: 'Atmospheric particles', hint: 'Inspection particles and floating dust' },
];

const LAYER_TITLES: Record<DrawerTab, string> = {
  inspect: 'Inspection Drawer',
  events: 'Synthetic Events',
  layers: 'Inspection Layers',
};

function SelectedDefect({ event, children }: { event: InspectionEvent; children?: ReactNode }) {
  const signalsQ = useServiceQuery(getSignalData);
  const selectDefect = useSimulationStore((s) => s.selectDefect);
  const setCameraMode = useSimulationStore((s) => s.setCameraMode);
  const signal = signalsQ.data?.find((s) => s.defectId === event.id);
  const color = classColor(event.defectClass);

  return (
    <div className="space-y-3">
      <div
        className="rounded-xl border p-3.5"
        style={{ borderColor: rgba(color, 0.35), background: `linear-gradient(180deg, ${rgba(color, 0.13)}, rgba(10,18,13,0.7))` }}
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="label-caps">Synthetic inspection event</div>
            <div className="mt-1 flex items-center gap-2 font-display text-[17px] font-semibold" style={{ color }}>
              <span className="h-2 w-2 rounded-full" style={{ background: color }} />
              {event.defectClass}
            </div>
          </div>
          <span className="chip shrink-0" style={{ borderColor: rgba(severityColor(event.severity), 0.45), color: severityColor(event.severity) }}>
            {event.severity}
          </span>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <span className="chip font-mono">{event.id}</span>
          <span className="chip font-mono text-ivory">{event.chainageLabel}</span>
          <span className="chip">{event.railSide}</span>
          <span className="chip border-champagne/30 text-champagne">{event.modality}</span>
        </div>
      </div>

      {signal && (
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <span className="label-caps">Synthetic {event.modality} {event.modality === 'UT' ? 'A-scan' : 'leakage trace'}</span>
            <span className="text-[10px] text-muted">illustrative</span>
          </div>
          <MiniSignal
            values={event.modality === 'UT' ? signal.processed.slice(0, 256) : signal.mfl}
            color={event.modality === 'UT' ? '#42E6A0' : '#C6AD78'}
            height={56}
            ariaLabel={`Synthetic ${event.modality} signal preview for ${event.id}`}
          />
        </div>
      )}

      <div className="rounded-xl border border-[#91d9b2]/12 bg-[#0a130e]/60 px-3.5 py-1">
        <KeyValue k="Rail side" v={event.railSide} />
        <KeyValue k="Modality" v={event.modality === 'UT' ? 'UT · ultrasonic' : 'MFL · magnetic flux'} />
        <KeyValue k="Classification" v={event.defectClass} accent={color} />
        <KeyValue k="Severity" v={event.severity} accent={severityColor(event.severity)} />
        <KeyValue k="Depth (illustrative)" v={event.depthMm > 0 ? `${event.depthMm.toFixed(1)} mm` : '—'} />
        <KeyValue k="Length (illustrative)" v={event.lengthMm > 0 ? `${event.lengthMm} mm` : '—'} />
        <KeyValue k="Confidence (illustrative)" v={`${(event.confidence * 100).toFixed(0)}%`} />
        <KeyValue k="Maintenance priority" v={priorityLabel(event.priority)} accent={priorityColor(event.priority)} />
      </div>

      <div>
        <div className="flex items-center justify-between">
          <span className="label-caps">Illustrative confidence</span>
          <span className="num font-mono text-[11px] text-green-soft">{(event.confidence * 100).toFixed(0)}%</span>
        </div>
        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[#0a130e]">
          <div
            className="h-full rounded-full"
            style={{ width: `${event.confidence * 100}%`, background: `linear-gradient(90deg, #19b879, ${color})` }}
          />
        </div>
      </div>

      <div>
        <div className="label-caps mb-1.5">Suggested action</div>
        <p className="rounded-lg border border-[#91d9b2]/12 bg-[#0c1a12]/70 px-3 py-2.5 text-[12.5px] leading-relaxed text-ivory">
          {event.action}
        </p>
      </div>

      <p className="text-[11.5px] leading-relaxed text-muted">{event.description}</p>

      <div className="rounded-xl border border-[#91d9b2]/12 bg-[#08110c]/70 p-3">
        <div className="label-caps mb-1.5 text-champagne/90">Evidence & provenance</div>
        <ul className="space-y-1.5 text-[11px] leading-relaxed text-muted">
          <li>
            <span className="text-green-soft">Input modality:</span> {event.modality} ·{' '}
            {event.modality === 'UT' ? 'synthetic ultrasonic A-scan' : 'synthetic MFL leakage trace'}
          </li>
          <li>
            <span className="text-green-soft">Processing stage:</span> classification output (conceptual)
          </li>
          <li>
            <span className="text-green-soft">Class meaning:</span> {CLASS_DESCRIPTIONS[event.defectClass]}
          </li>
          <li>
            <span className="text-green-soft">Illustrative value:</span> yes. Confidence, depth and length are synthetic and not a
            trained model result.
          </li>
        </ul>
      </div>

      {children}

      <div className="flex gap-2 pt-1">
        <Link to="/signals" className="btn btn-ghost flex-1 px-3 py-2 text-xs">
          Open signal analysis
        </Link>
        <button
          type="button"
          className="btn btn-ghost px-3 py-2 text-xs"
          onClick={() => {
            selectDefect(null);
            setCameraMode('front');
          }}
        >
          Close focus
        </button>
      </div>
    </div>
  );
}

function Overview({ events }: { events: InspectionEvent[] }) {
  const speedKmh = useSimulationStore((s) => s.speedKmh);
  const chainageLabel = useSimulationStore((s) => s.chainageLabel);
  const progress = useSimulationStore((s) => s.progress);
  const playing = useSimulationStore((s) => s.playing);
  const focusDefect = useSimulationStore((s) => s.focusDefect);
  const metricsQ = useServiceQuery(getDemoMetrics);
  const metrics = metricsQ.data;

  const upcoming = [...events]
    .map((e) => ({ e, ahead: mod1(e.u - progress) }))
    .sort((a, b) => a.ahead - b.ahead)
    .slice(0, 3);

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[#91d9b2]/12 bg-[#0a130e]/60 p-3.5">
        <div className="flex items-center justify-between">
          <span className="label-caps text-green-soft">Train telemetry</span>
          <span className={`flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] ${playing ? 'text-emerald-bright' : 'text-amber'}`}>
            <span className={`h-1.5 w-1.5 rounded-full ${playing ? 'animate-pulse-dot bg-emerald-bright' : 'bg-amber'}`} />
            {playing ? 'Inspecting' : 'Standby'}
          </span>
        </div>
        <div className="mt-3 grid grid-cols-3 gap-2">
          <div>
            <div className="text-[10px] uppercase tracking-[0.12em] text-muted">Speed</div>
            <div className="num mt-1 font-display text-[17px] font-semibold text-ivory">{speedKmh.toFixed(0)}<span className="ml-1 text-[10px] font-medium text-muted">km/h</span></div>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-[0.12em] text-muted">Chainage</div>
            <div className="num mt-1 font-mono text-[13px] font-medium text-ivory">{chainageLabel}</div>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-[0.12em] text-muted">Progress</div>
            <div className="num mt-1 font-display text-[17px] font-semibold text-ivory">{(progress * 100).toFixed(0)}<span className="text-[10px] font-medium text-muted">%</span></div>
          </div>
        </div>
        <div className="mt-2.5 h-1 overflow-hidden rounded-full bg-[#07100b]">
          <div className="h-full rounded-full bg-gradient-to-r from-emerald to-emerald-bright" style={{ width: `${Math.max(2, progress * 100)}%` }} />
        </div>
      </div>

      <div className="rounded-xl border border-[#91d9b2]/12 bg-[#0a130e]/60 p-3.5">
        <div className="label-caps mb-3 text-green-soft">Corridor condition mix (illustrative)</div>
        <div className="flex items-center gap-4">
          <Donut
            size={116}
            thickness={10}
            centerValue={`${metrics?.healthyPct ?? 92}%`}
            centerLabel="Healthy"
            segments={[
              { value: metrics?.healthyPct ?? 92, color: '#20C982', label: 'Healthy' },
              { value: metrics?.warningPct ?? 5, color: '#EBA43B', label: 'Warning' },
              { value: metrics?.criticalPct ?? 3, color: '#EA514A', label: 'Critical' },
            ]}
          />
          <div className="flex-1 space-y-2 text-[12px]">
            {[
              ['Healthy', `${metrics?.healthyPct ?? 92}%`, '#20C982'],
              ['Warning', `${metrics?.warningPct ?? 5}%`, '#EBA43B'],
              ['Critical', `${metrics?.criticalPct ?? 3}%`, '#EA514A'],
            ].map(([label, value, color]) => (
              <div key={label} className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-2 text-muted">
                  <span className="h-2 w-2 rounded-full" style={{ background: color }} />
                  {label}
                </span>
                <span className="num font-mono text-ivory">{value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div>
        <div className="label-caps mb-2">Next synthetic events ahead</div>
        <div className="space-y-1.5">
          {upcoming.map(({ e, ahead }) => (
            <button
              key={e.id}
              type="button"
              onClick={() => focusDefect(e.id)}
              className="flex w-full items-center gap-3 rounded-lg border border-[#91d9b2]/12 bg-[#0a130e]/50 px-3 py-2.5 text-left transition-colors hover:border-emerald-bright/40 hover:bg-[#14271c]/70"
            >
              <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: classColor(e.defectClass) }} />
              <span className="min-w-0 flex-1">
                <span className="block font-mono text-[11.5px] text-ivory">{e.chainageLabel} · {e.railSide}</span>
                <span className="block text-[11px] text-muted">{e.defectClass}</span>
              </span>
              <span className="num shrink-0 font-mono text-[10px] text-green-soft">+{Math.round(ahead * 3200)} m</span>
            </button>
          ))}
          {upcoming.length === 0 && <div className="text-[12px] text-muted">No synthetic events loaded.</div>}
        </div>
      </div>

      <div className="flex items-start gap-2 rounded-lg border border-[#91d9b2]/12 bg-[#08110c]/70 px-3 py-2.5 text-[11px] leading-relaxed text-muted">
        <Info size={13} className="mt-0.5 shrink-0 text-green-soft" />
        Select a glowing marker in the scene, a chainage post, or an event to focus the camera and open its synthetic record.
      </div>
    </div>
  );
}

function EventsTab({ events, loading }: { events: InspectionEvent[]; loading: boolean }) {
  const focusDefect = useSimulationStore((s) => s.focusDefect);
  const selectedId = useSimulationStore((s) => s.selectedDefectId);
  if (loading) return <LoadingBlock label="Loading synthetic events…" rows={4} />;
  return (
    <div className="space-y-2">
      <p className="text-[11px] leading-relaxed text-muted">
        Six synthetic inspection events are seeded along the demo corridor. Select one to fly the camera to its rail section.
      </p>
      {events.map((e) => {
        const color = classColor(e.defectClass);
        const active = selectedId === e.id;
        return (
          <button
            key={e.id}
            type="button"
            onClick={() => focusDefect(e.id)}
            className={`w-full rounded-xl border px-3.5 py-3 text-left transition-all ${
              active ? 'border-emerald-bright/45 bg-emerald/10' : 'border-[#91d9b2]/12 bg-[#0a130e]/55 hover:border-[#91d9b2]/30 hover:bg-[#14271c]/70'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-2 font-mono text-[12px] font-medium text-ivory">
                <span className="h-2 w-2 rounded-full" style={{ background: color }} />
                {e.chainageLabel}
              </span>
              <span className="num font-mono text-[10px] text-muted">{e.id}</span>
            </div>
            <div className="mt-1.5 flex items-center justify-between gap-2">
              <span className="text-[12px] font-medium" style={{ color }}>{e.defectClass}</span>
              <span className="text-[10px] uppercase tracking-[0.1em]" style={{ color: priorityColor(e.priority) }}>
                {e.priority} · {PRIORITY_LABELS[e.priority].split('—')[1]?.trim()}
              </span>
            </div>
            <div className="mt-1 text-[10.5px] text-muted">
              {e.railSide} · {e.modality} · {e.severity} severity · confidence {(e.confidence * 100).toFixed(0)}% (illustrative)
            </div>
          </button>
        );
      })}
    </div>
  );
}

function LayersTab() {
  const utOn = useSimulationStore((s) => s.ut);
  const mflOn = useSimulationStore((s) => s.mfl);
  const scanOn = useSimulationStore((s) => s.scanBeam);
  const markersOn = useSimulationStore((s) => s.markers);
  const riskOn = useSimulationStore((s) => s.riskOverlay);
  const postsOn = useSimulationStore((s) => s.chainagePosts);
  const particlesOn = useSimulationStore((s) => s.particles);
  const layers: Record<LayerKey, boolean> = {
    ut: utOn,
    mfl: mflOn,
    scanBeam: scanOn,
    markers: markersOn,
    riskOverlay: riskOn,
    chainagePosts: postsOn,
    particles: particlesOn,
  };
  const railOpacity = useSimulationStore((s) => s.railOpacity);
  const quality = useSimulationStore((s) => s.quality);
  const toggleLayer = useSimulationStore((s) => s.toggleLayer);
  const setRailOpacity = useSimulationStore((s) => s.setRailOpacity);
  const setQuality = useSimulationStore((s) => s.setQuality);

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[#91d9b2]/12 bg-[#0a130e]/55 px-1.5 py-1">
        {LAYER_ROWS.map((row) => (
          <ToggleSwitch
            key={row.key}
            checked={layers[row.key]}
            onChange={() => toggleLayer(row.key)}
            label={row.label}
            hint={row.hint}
          />
        ))}
      </div>

      <div className="rounded-xl border border-[#91d9b2]/12 bg-[#0a130e]/55 p-3.5">
        <div className="flex items-center justify-between">
          <span className="label-caps">Rail transparency</span>
          <span className="num font-mono text-[11px] text-green-soft">{Math.round(railOpacity * 100)}% opaque</span>
        </div>
        <input
          type="range"
          min={0.1}
          max={1}
          step={0.05}
          value={railOpacity}
          onChange={(e) => setRailOpacity(Number(e.target.value))}
          aria-label="Rail opacity to reveal internal defects"
          className="range-emerald mt-3 w-full cursor-pointer"
          style={{ '--fill': `${((railOpacity - 0.1) / 0.9) * 100}%` } as React.CSSProperties}
        />
        <p className="mt-2 text-[11px] leading-relaxed text-muted">
          Lower the opacity to see inside the rail. Enable UT waves to show the cutaway, crack and subsurface void.
        </p>
      </div>

      <div className="rounded-xl border border-[#91d9b2]/12 bg-[#0a130e]/55 p-3.5">
        <div className="label-caps mb-2.5">Render quality</div>
        <div className="grid grid-cols-2 gap-2">
          {(['high', 'low'] as const).map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => setQuality(q)}
              aria-pressed={quality === q}
              className={`rounded-lg border px-3 py-2 text-[12px] font-medium capitalize transition-colors ${
                quality === q
                  ? 'border-emerald-bright/50 bg-emerald/15 text-emerald-bright'
                  : 'border-[#91d9b2]/15 bg-[#07100b]/60 text-muted hover:text-ivory'
              }`}
            >
              {q === 'high' ? 'High quality' : 'Lower quality'}
            </button>
          ))}
        </div>
        <p className="mt-2 text-[11px] leading-relaxed text-muted">
          Lower quality reduces shadows, bloom, pixel ratio and particle count for weaker laptops.
        </p>
      </div>

      <div className="rounded-xl border border-[#91d9b2]/12 bg-[#08110c]/70 p-3 text-[11px] leading-relaxed text-muted">
        <div className="label-caps mb-1.5 text-champagne/90">Simulation assumptions</div>
        <p>{GAUGE_LABEL}. Corridor: 3.2 km synthetic closed loop. All layers are explanatory and use synthetic demo data.</p>
      </div>
    </div>
  );
}

export function SideDrawer() {
  const open = useSimulationStore((s) => s.drawerOpen);
  const tab = useSimulationStore((s) => s.drawerTab);
  const selectedId = useSimulationStore((s) => s.selectedDefectId);
  const setDrawerOpen = useSimulationStore((s) => s.setDrawerOpen);
  const setDrawerTab = useSimulationStore((s) => s.setDrawerTab);
  const eventsQ = useServiceQuery(getInspectionEvents);
  const events = eventsQ.data ?? [];
  const selected = events.find((e) => e.id === selectedId) ?? null;

  return (
    <>
      <AnimatePresence>
        {open && (
          <motion.aside
            key="twin-drawer"
            initial={{ x: 40, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 40, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 320, damping: 34 }}
            className="pointer-events-auto fixed bottom-[176px] right-2 top-[64px] z-30 flex w-[min(88vw,336px)] flex-col overflow-hidden rounded-2xl border border-[#91d9b2]/15 bg-[#070d09]/92 shadow-panel backdrop-blur-md sm:right-3 sm:top-[68px] xl:bottom-[80px]"
            aria-label="Digital twin inspection drawer"
          >
            <div className="flex items-center justify-between border-b border-[#91d9b2]/10 px-3.5 py-3">
              <div>
                <div className="label-caps text-emerald-bright/80">Digital twin</div>
                <div className="mt-0.5 font-display text-[15px] font-semibold text-ivory">{LAYER_TITLES[tab]}</div>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Collapse drawer"
                title="Collapse drawer"
                className="icon-btn h-8 w-8"
              >
                <ChevronRight size={16} />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-1 border-b border-[#91d9b2]/10 px-2.5 py-2" role="tablist" aria-label="Drawer sections">
              {TABS.map((t) => {
                const Icon = t.icon;
                return (
                  <button
                    key={t.id}
                    type="button"
                    role="tab"
                    aria-selected={tab === t.id}
                    onClick={() => setDrawerTab(t.id)}
                    className={`flex items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-[11.5px] font-medium transition-colors ${
                      tab === t.id ? 'bg-emerald/15 text-emerald-bright' : 'text-muted hover:bg-[#14271c]/60 hover:text-ivory'
                    }`}
                  >
                    <Icon size={13} />
                    {t.label}
                  </button>
                );
              })}
            </div>

            <div className="flex-1 overflow-y-auto px-3.5 py-3.5">
              {tab === 'inspect' &&
                (eventsQ.loading ? (
                  <LoadingBlock label="Loading inspection data…" rows={4} />
                ) : selected ? (
                  <SelectedDefect event={selected} />
                ) : (
                  <Overview events={events} />
                ))}
              {tab === 'events' && <EventsTab events={events} loading={eventsQ.loading} />}
              {tab === 'layers' && <LayersTab />}
            </div>

            <div className="border-t border-[#91d9b2]/10 px-3.5 py-2.5 text-[10px] uppercase tracking-[0.14em] text-muted">
              Synthetic demo data · illustrative only
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {!open && (
        <motion.button
          key="drawer-reopen"
          type="button"
          initial={{ opacity: 0, x: 12 }}
          animate={{ opacity: 1, x: 0 }}
          onClick={() => setDrawerOpen(true)}
          aria-label="Open inspection drawer"
          className="hud pointer-events-auto fixed right-3 top-[70px] z-30 inline-flex items-center gap-1.5 rounded-xl px-2.5 py-2 text-[11px] font-medium text-green-soft transition-colors hover:text-emerald-bright"
        >
          <ChevronLeft size={15} />
          Inspect
        </motion.button>
      )}
    </>
  );
}
