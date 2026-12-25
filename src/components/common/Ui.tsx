import type { ReactNode } from 'react';
import { AlertTriangle, Info, Inbox } from 'lucide-react';

export function PageHeader({
  index,
  title,
  subtitle,
  actions,
}: {
  index: string;
  title: string;
  subtitle: string;
  actions?: ReactNode;
}) {
  return (
    <header className="mb-8 flex flex-col gap-5 border-b border-[#91d9b2]/10 pb-7 lg:flex-row lg:items-end lg:justify-between">
      <div className="max-w-3xl">
        <div className="label-caps flex items-center gap-2 text-emerald-bright/90">
          <span>PAGE {index}</span>
          <span className="h-px w-8 bg-emerald-bright/40" />
          <span className="text-champagne/90">TrackSense · Synthetic demo</span>
        </div>
        <h1 className="mt-3 font-display text-3xl font-semibold leading-tight text-ivory sm:text-4xl">{title}</h1>
        <p className="mt-3 text-sm leading-relaxed text-muted sm:text-[15px]">{subtitle}</p>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
    </header>
  );
}

export function SectionTitle({ eyebrow, title, right }: { eyebrow?: string; title: string; right?: ReactNode }) {
  return (
    <div className="mb-4 flex items-end justify-between gap-4">
      <div>
        {eyebrow && <div className="label-caps mb-1.5 text-emerald-bright/80">{eyebrow}</div>}
        <h2 className="font-display text-lg font-semibold text-ivory sm:text-xl">{title}</h2>
      </div>
      {right}
    </div>
  );
}

export function Metric({ label, value, unit, hint }: { label: string; value: string; unit?: string; hint?: string }) {
  return (
    <div>
      <div className="label-caps">{label}</div>
      <div className="num mt-1.5 font-display text-2xl font-semibold text-ivory">
        {value}
        {unit && <span className="ml-1 text-sm font-medium text-muted">{unit}</span>}
      </div>
      {hint && <div className="mt-1 text-[11px] text-muted">{hint}</div>}
    </div>
  );
}

export function ToggleSwitch({
  checked,
  onChange,
  label,
  hint,
}: {
  checked: boolean;
  onChange: () => void;
  label: string;
  hint?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={onChange}
      className="group flex w-full items-center justify-between gap-3 rounded-lg border border-transparent px-2 py-2 text-left transition-colors hover:border-[#91d9b2]/15 hover:bg-[#14271c]/60"
    >
      <span>
        <span className="block text-[13px] font-medium text-ivory">{label}</span>
        {hint && <span className="mt-0.5 block text-[11px] text-muted">{hint}</span>}
      </span>
      <span
        className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors ${
          checked ? 'border-emerald-bright/70 bg-emerald/40' : 'border-[#91d9b2]/20 bg-[#0a130e]'
        }`}
      >
        <span
          className={`absolute h-3.5 w-3.5 rounded-full transition-all ${
            checked ? 'left-[18px] bg-emerald-bright shadow-[0_0_10px_rgba(66,230,160,0.7)]' : 'left-[3px] bg-muted/70'
          }`}
        />
      </span>
    </button>
  );
}

export function SyntheticNote({ children, tone = 'muted' }: { children: ReactNode; tone?: 'muted' | 'amber' }) {
  return (
    <div
      className={`flex items-start gap-2 rounded-lg border px-3 py-2.5 text-[11.5px] leading-relaxed ${
        tone === 'amber'
          ? 'border-amber/30 bg-amber/[0.06] text-[#f0d6a8]'
          : 'border-[#91d9b2]/12 bg-[#0a130e]/70 text-muted'
      }`}
    >
      <Info size={14} className={`mt-0.5 shrink-0 ${tone === 'amber' ? 'text-amber' : 'text-green-soft'}`} />
      <span>{children}</span>
    </div>
  );
}

export function LoadingBlock({ label = 'Loading synthetic demo data…', rows = 3 }: { label?: string; rows?: number }) {
  return (
    <div className="panel p-6" role="status" aria-live="polite">
      <div className="flex items-center gap-3 text-sm text-green-soft">
        <span className="inline-block h-2 w-2 animate-pulse-dot rounded-full bg-emerald-bright" />
        {label}
      </div>
      <div className="mt-5 space-y-3">
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} className="loading-bar h-9 rounded-lg" style={{ opacity: 1 - i * 0.2 }} />
        ))}
      </div>
    </div>
  );
}

export function EmptyState({ title, body, icon }: { title: string; body: string; icon?: ReactNode }) {
  return (
    <div className="panel flex flex-col items-center justify-center px-6 py-10 text-center">
      <div className="mb-3 text-green-soft/70">{icon ?? <Inbox size={22} />}</div>
      <div className="font-display text-sm font-semibold text-ivory">{title}</div>
      <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-muted">{body}</p>
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="panel border-critical/30 px-5 py-6" role="alert">
      <div className="flex items-center gap-2 text-sm font-medium text-critical">
        <AlertTriangle size={16} /> Demo data could not be loaded
      </div>
      <p className="mt-1.5 text-xs text-muted">{message}</p>
      {onRetry && (
        <button type="button" onClick={onRetry} className="btn btn-ghost mt-4 text-xs">
          Retry
        </button>
      )}
    </div>
  );
}

export function KeyValue({ k, v, accent }: { k: string; v: ReactNode; accent?: string }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-[#91d9b2]/10 py-2 last:border-b-0">
      <span className="text-[11px] uppercase tracking-[0.12em] text-muted">{k}</span>
      <span className="num text-right text-[12.5px] font-medium text-ivory" style={accent ? { color: accent } : undefined}>
        {v}
      </span>
    </div>
  );
}

export function pctWidth(v: number, min = 2): string {
  return `${Math.max(min, Math.min(100, v * 100))}%`;
}
