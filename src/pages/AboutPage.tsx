import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowDown,
  CheckCircle2,
  Cpu,
  Database,
  FileText,
  GitBranch,
  Layers,
  ShieldAlert,
  Target,
  TrainFront,
  Users,
  Wrench,
} from 'lucide-react';
import { Page } from '../components/common/Page';
import { PageHeader, SectionTitle, SyntheticNote } from '../components/common/Ui';
import { MiniSignal } from '../components/charts/SignalCharts';
import { useServiceQuery } from '../hooks/useServiceQuery';
import { getSignalData } from '../services/signalService';
import { DEMO_META } from '../data/demoRailway';

const OBJECTIVES = [
  { icon: Database, title: 'Analyse existing datasets', text: 'Use existing ultrasonic and MFL inspection records as the input. No physical scanning and no live sensor feed.' },
  { icon: Layers, title: 'Combine signal views', text: 'Explain preprocessing, FFT features and wavelet analysis for ultrasonic and leakage-flux channels.' },
  { icon: Target, title: 'Classify four labels', text: 'Healthy Rail, Normal Weld, Subsurface Void and Surface Spalling — with an explicit conceptual 1D-CNN workflow.' },
  { icon: TrainFront, title: 'Map defects to chainage', text: 'Show synthetic events on a 3D railway digital twin with chainage, rail side, severity and provenance.' },
  { icon: Wrench, title: 'Prioritise maintenance', text: 'Convert illustrative detections into a P1 / P2 / P3 queue with recommended actions and a demo report.' },
  { icon: ShieldAlert, title: 'Stay honest and software-only', text: 'Label every value as synthetic or illustrative. No real accuracy, customers, deployment claims or live telemetry.' },
];

const FLOW_STEPS = [
  { icon: Database, label: 'Input', text: 'Existing UT & MFL datasets' },
  { icon: GitBranch, label: 'Preprocess', text: 'Denoise & normalise' },
  { icon: Layers, label: 'Features', text: 'FFT + wavelet features' },
  { icon: Cpu, label: 'AI / ML', text: 'Conceptual 1D-CNN' },
  { icon: TrainFront, label: 'Classify', text: 'Four class labels' },
  { icon: FileText, label: 'Visualise', text: 'Digital twin & signals' },
  { icon: Wrench, label: 'Maintain', text: 'Priority queue & report' },
];

const API_ENDPOINTS = [
  ['POST /api/v1/datasets', 'Dataset upload (UT / MFL files)'],
  ['POST /api/v1/signals/ut/process', 'Ultrasonic denoise, FFT & wavelet features'],
  ['POST /api/v1/signals/mfl/process', 'MFL leakage processing & anomaly features'],
  ['POST /api/v1/classify', '1D-CNN defect classification'],
  ['GET /api/v1/inspections', 'Inspection records & chainage mapping'],
  ['POST /api/v1/risk', 'Section risk assessment (illustrative)'],
  ['GET /api/v1/maintenance/report', 'Maintenance report export'],
];

const fadeUp = {
  initial: { opacity: 0, y: 14 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.2 },
};

/**
 * About — engineering problem, objectives, UT/MFL explanation, system
 * architecture, conceptual 1D-CNN workflow, team and event.
 */
export default function AboutPage() {
  const signalsQ = useServiceQuery(getSignalData);
  const signals = signalsQ.data ?? [];
  const utSig = signals.find((s) => s.defectId === 'TS-005');
  const mflSig = signals.find((s) => s.defectId === 'TS-006');

  return (
    <Page>
      <PageHeader
        index="07"
        title="About TrackSense"
        subtitle="An AI-powered railway track defect detection and predictive maintenance concept by Team INNOVNEXA for Tech Expo 2027. TrackSense is a software-only solution that analyses existing inspection data."
        actions={
          <>
            <Link to="/twin" className="btn btn-primary text-xs">
              Open Digital Twin <ArrowRight size={14} />
            </Link>
            <Link to="/inspection" className="btn btn-ghost text-xs">
              Inspect the pipeline
            </Link>
          </>
        }
      />

      {/* Problem & concept */}
      <div className="grid gap-5 lg:grid-cols-2">
        <motion.section {...fadeUp} className="panel p-5 sm:p-6">
          <SectionTitle eyebrow="Railway inspection problem" title="Defects can hide below the surface" />
          <p className="text-[13.5px] leading-relaxed text-green-soft/90">
            Rails carry heavy cyclic loads. Some of the most important defects stay hidden beneath the visible rail surface, so a
            visual walk-by inspection can miss them. TrackSense explains the analysis of four defect families:
          </p>
          <ul className="mt-4 space-y-2.5 text-[13px] text-ivory/90">
            {[
              'Internal fatigue cracks in the railhead',
              'Subsurface cavities and voids in the rail web',
              'Thermite weld imperfections, including porosity and trapped slag',
              'Surface spalling on the running band',
            ].map((t) => (
              <li key={t} className="flex items-start gap-2.5">
                <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-emerald-bright" />
                {t}
              </li>
            ))}
          </ul>
        </motion.section>

        <motion.section {...fadeUp} transition={{ delay: 0.06 }} className="panel p-5 sm:p-6">
          <SectionTitle eyebrow="What TrackSense is" title="A software concept, not a scanning device" />
          <p className="text-[13.5px] leading-relaxed text-green-soft/90">
            TrackSense is a software-only concept. It analyses inspection datasets that already exist — ultrasonic testing (UT) and
            magnetic flux leakage (MFL) — and turns them into classified, chainage-mapped insights.
          </p>
          <p className="mt-3 text-[13.5px] leading-relaxed text-green-soft/90">
            It does not physically scan railway tracks and does not receive live sensor data. This website is a conceptual digital
            twin with synthetic demonstration data: all charts, events, confidence values, risk scores and predictions are simulated
            and illustrative.
          </p>
          <div className="mt-4 rounded-xl border border-amber/30 bg-amber/[0.06] px-3.5 py-3 text-[11.5px] leading-relaxed text-[#f0d6a8]">
            No real-world accuracy, customer deployment, certification or validated prediction is claimed anywhere in this project.
          </div>
        </motion.section>
      </div>

      {/* Objectives */}
      <section className="mt-8">
        <SectionTitle eyebrow="Project objectives" title="What the prototype sets out to show" />
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {OBJECTIVES.map((o, i) => {
            const Icon = o.icon;
            return (
              <motion.div key={o.title} {...fadeUp} transition={{ delay: i * 0.04 }} className="panel-flat p-4">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-emerald-bright/25 bg-emerald/10 text-emerald-bright">
                  <Icon size={17} />
                </div>
                <div className="mt-3 font-display text-[14.5px] font-semibold text-ivory">{o.title}</div>
                <p className="mt-1.5 text-[12px] leading-relaxed text-muted">{o.text}</p>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* UT & MFL explanation */}
      <section className="mt-8">
        <SectionTitle eyebrow="Inspection methods" title="Ultrasonic testing and magnetic flux leakage" />
        <div className="grid gap-5 lg:grid-cols-2">
          <motion.div {...fadeUp} className="panel p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="label-caps text-emerald-bright/85">UT · Ultrasonic Testing</div>
                <h3 className="mt-1.5 font-display text-lg font-semibold text-ivory">Sound finds what the eye cannot</h3>
              </div>
              <span className="chip border-emerald-bright/30 text-emerald-bright">Internal defects</span>
            </div>
            <p className="mt-3 text-[13px] leading-relaxed text-green-soft/90">
              A probe sends high-frequency pulses into the rail. Echoes return from material boundaries. An internal crack or cavity
              adds an earlier echo and can reduce the back-wall echo. The result is an A-scan: amplitude against time.
            </p>
            <ul className="mt-3 space-y-2 text-[12.5px] text-ivory/90">
              <li className="flex gap-2.5"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-bright" />Noise reduction, normalisation, FFT and wavelet analysis</li>
              <li className="flex gap-2.5"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-bright" />Primary method for railhead cracks, web voids and weld indications</li>
              <li className="flex gap-2.5"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-bright" />Shown here with a synthetic A-scan and translucent rail cutaway</li>
            </ul>
            <div className="mt-4">
              {utSig ? (
                <>
                  <MiniSignal values={utSig.processed.slice(0, 256)} color="#42E6A0" height={64} ariaLabel="Synthetic UT A-scan preview" />
                  <div className="mt-1.5 text-[10.5px] text-muted">Synthetic processed A-scan preview · illustrative</div>
                </>
              ) : (
                <div className="text-[11px] text-muted">Synthetic preview loads with the demo dataset.</div>
              )}
            </div>
          </motion.div>

          <motion.div {...fadeUp} transition={{ delay: 0.06 }} className="panel p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="label-caps text-champagne">MFL · Magnetic Flux Leakage</div>
                <h3 className="mt-1.5 font-display text-lg font-semibold text-ivory">Surface defects disturb the field</h3>
              </div>
              <span className="chip border-champagne/30 text-champagne">Surface / near-surface</span>
            </div>
            <p className="mt-3 text-[13px] leading-relaxed text-green-soft/90">
              The rail is magnetised and sensors measure the magnetic flux that leaks out. A surface flaw such as spalling or a weld
              imperfection distorts the field, producing a local bipolar change in the leakage signal.
            </p>
            <ul className="mt-3 space-y-2 text-[12.5px] text-ivory/90">
              <li className="flex gap-2.5"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-champagne" />Sensitive to railhead spalling and thermite weld anomalies</li>
              <li className="flex gap-2.5"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-champagne" />Weaker response for deep internal cavities — UT is primary there</li>
              <li className="flex gap-2.5"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-champagne" />Shown here with synthetic leakage traces and field-inspired arcs</li>
            </ul>
            <div className="mt-4">
              {mflSig ? (
                <>
                  <MiniSignal values={mflSig.mfl} color="#C6AD78" height={64} ariaLabel="Synthetic MFL leakage signal preview" />
                  <div className="mt-1.5 text-[10.5px] text-muted">Synthetic MFL leakage channel preview · illustrative</div>
                </>
              ) : (
                <div className="text-[11px] text-muted">Synthetic preview loads with the demo dataset.</div>
              )}
            </div>
          </motion.div>
        </div>
      </section>

      {/* System architecture */}
      <section className="mt-8">
        <SectionTitle
          eyebrow="System architecture"
          title="Data to decision — the TrackSense concept"
          right={<span className="chip border-champagne/30 text-champagne">Engineering-style flow</span>}
        />
        <div className="panel p-5 sm:p-6">
          <div className="flex flex-col items-stretch gap-2 lg:flex-row lg:items-center">
            {FLOW_STEPS.map((step, i) => {
              const Icon = step.icon;
              return (
                <div key={step.label} className="flex flex-1 flex-col items-stretch gap-2 lg:flex-row lg:items-center">
                  <motion.div
                    initial={{ opacity: 0, y: 12 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.4 }}
                    transition={{ delay: i * 0.08, duration: 0.4 }}
                    className="relative flex-1 rounded-xl border border-[#91d9b2]/15 bg-gradient-to-b from-[#14271c]/80 to-[#0a130e]/85 px-3.5 py-3.5"
                  >
                    <div className="flex items-center justify-between">
                      <Icon size={16} className={i % 2 === 0 ? 'text-emerald-bright' : 'text-champagne'} />
                      <span className="num font-mono text-[10px] text-muted">0{i + 1}</span>
                    </div>
                    <div className="mt-2 text-[12.5px] font-semibold text-ivory">{step.label}</div>
                    <div className="mt-0.5 text-[10.5px] leading-snug text-muted">{step.text}</div>
                  </motion.div>
                  {i < FLOW_STEPS.length - 1 && (
                    <div className="flex shrink-0 items-center justify-center text-champagne/70">
                      <ArrowDown size={14} className="lg:hidden" />
                      <ArrowRight size={14} className="hidden lg:block" />
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="mt-5 grid gap-3 border-t border-[#91d9b2]/10 pt-5 md:grid-cols-2">
            <div className="rounded-xl border border-[#91d9b2]/12 bg-[#0a130e]/60 p-4">
              <div className="label-caps text-emerald-bright/85">This prototype · frontend only</div>
              <p className="mt-2 text-[12px] leading-relaxed text-muted">
                React · TypeScript · Vite · Tailwind CSS · Three.js / React Three Fiber / Drei · GSAP ScrollTrigger · Framer Motion ·
                Zustand · Recharts · Lucide. Local synthetic data is accessed through a typed service layer. No backend, database or
                authentication exists.
              </p>
            </div>
            <div className="rounded-xl border border-[#91d9b2]/12 bg-[#0a130e]/60 p-4">
              <div className="label-caps text-champagne/90">Planned future backend · not implemented</div>
              <p className="mt-2 text-[12px] leading-relaxed text-muted">
                Python · FastAPI · NumPy + SciPy + PyWavelets for signal processing · TensorFlow + scikit-learn for a 1D-CNN classifier
                · PostgreSQL or MongoDB for records. The service interface in <span className="font-mono text-green-soft">src/services</span> is
                shaped so a FastAPI client can replace the demo provider without rewriting the UI.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 1D-CNN workflow + future API */}
      <div className="mt-8 grid gap-5 lg:grid-cols-12">
        <section className="panel p-5 sm:p-6 lg:col-span-7">
          <SectionTitle
            eyebrow="Conceptual 1D-CNN workflow"
            title="How a future classifier would work"
            right={<span className="chip border-champagne/30 text-champagne">Conceptual · not trained</span>}
          />
          <ol className="space-y-3">
            {[
              ['01', 'Input trace', 'A normalised 1D signal segment (UT A-scan or MFL channel) of fixed length, e.g. 512 samples.'],
              ['02', 'Feature learning', 'Stacked 1D convolution and pooling blocks learn local echo and leakage patterns across the trace.'],
              ['03', 'Regularisation', 'Batch normalisation, dropout and global average pooling reduce overfitting in the planned design.'],
              ['04', 'Softmax output', 'A dense layer produces four class scores: Healthy Rail, Normal Weld, Subsurface Void, Surface Spalling.'],
            ].map(([n, t, d]) => (
              <li key={n} className="flex gap-3.5">
                <span className="num flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-emerald-bright/25 bg-emerald/10 font-mono text-[11px] text-emerald-bright">
                  {n}
                </span>
                <div>
                  <div className="text-[13px] font-semibold text-ivory">{t}</div>
                  <div className="mt-0.5 text-[12px] leading-relaxed text-muted">{d}</div>
                </div>
              </li>
            ))}
          </ol>
          <div className="mt-4">
            <SyntheticNote tone="amber">
              No network weights, training dataset, validation split or accuracy metric exist in this prototype. All class scores and
              confidence values on this site are illustrative.
            </SyntheticNote>
          </div>
        </section>

        <section className="panel p-5 sm:p-6 lg:col-span-5">
          <SectionTitle eyebrow="Future integration" title="Planned FastAPI contract" right={<span className="chip border-champagne/30 text-champagne">Not implemented</span>} />
          <div className="overflow-hidden rounded-xl border border-[#91d9b2]/12">
            {API_ENDPOINTS.map(([ep, desc], i) => (
              <div key={ep} className={`flex flex-col gap-0.5 px-3.5 py-2.5 ${i % 2 === 0 ? 'bg-[#0a130e]/70' : 'bg-[#0c1912]/60'}`}>
                <span className="font-mono text-[11px] text-emerald-bright">{ep}</span>
                <span className="text-[11px] text-muted">{desc}</span>
              </div>
            ))}
          </div>
          <p className="mt-3 text-[11px] leading-relaxed text-muted">
            A short architecture note is included at <span className="font-mono text-green-soft">docs/ARCHITECTURE.md</span> in the
            project folder.
          </p>
        </section>
      </div>

      {/* Team & event */}
      <section className="panel mt-8 overflow-hidden">
        <div className="grid gap-6 p-5 sm:p-7 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-8">
            <div className="label-caps text-champagne/90">Team &amp; event</div>
            <h2 className="mt-2 font-display text-2xl font-semibold text-ivory sm:text-3xl">
              Team <span className="text-gradient-emerald">INNOVNEXA</span>
            </h2>
            <p className="mt-3 max-w-2xl text-[13.5px] leading-relaxed text-green-soft/90">
              TrackSense is presented by Team INNOVNEXA at <span className="text-ivory">Tech Expo 2027</span>. The project is a
              demonstration of how existing railway inspection data can be processed, classified and visualised to support safer,
              condition-based maintenance decisions.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <span className="chip border-emerald-bright/30 text-emerald-bright"><Users size={12} /> Team INNOVNEXA</span>
              <span className="chip border-champagne/30 text-champagne">Tech Expo 2027</span>
              <span className="chip">Software-only · synthetic demo</span>
            </div>
          </div>
          <div className="lg:col-span-4">
            <div className="rounded-2xl border border-[#91d9b2]/15 bg-[#07100b]/80 p-5">
              <div className="label-caps text-green-soft">Demo identifiers</div>
              <div className="mt-3 space-y-2 text-[12px]">
                <div className="flex justify-between gap-3">
                  <span className="text-muted">Product</span>
                  <span className="font-display font-semibold tracking-[0.12em] text-ivory">{DEMO_META.product}</span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-muted">Tagline</span>
                  <span className="text-right text-green-soft">{DEMO_META.tagline}</span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-muted">Demo inspection ID</span>
                  <span className="font-mono text-[11px] text-champagne">{DEMO_META.demoInspectionId}</span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-muted">HUD label</span>
                  <span className="text-right text-[10px] uppercase tracking-[0.1em] text-green-soft">Conceptual Digital Twin · Synthetic Demo Data</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="mt-5">
        <SyntheticNote tone="amber">
          <span className="font-medium text-amber">Disclaimer.</span> TrackSense is a software-only concept that analyses existing
          inspection datasets. This website does not physically scan railway tracks, receive live sensor data or run a trained AI
          model. All events, signals, confidence values, risk indices, predictions, chart values and maintenance actions are synthetic
          demonstration data and must not be used for real railway safety decisions.
        </SyntheticNote>
      </div>
    </Page>
  );
}
