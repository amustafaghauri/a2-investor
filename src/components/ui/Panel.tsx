import { useEffect, type ReactNode } from 'react';
import { X } from 'lucide-react';

/* ─────────────────────────────── Panel ───────────────────────────────── */

export function Panel({
  children,
  className = '',
  padded = true,
  glow = false,
}: {
  children: ReactNode;
  className?: string;
  padded?: boolean;
  glow?: boolean;
}) {
  return (
    <section
      className={`rounded-2xl border border-edge bg-panel ${glow ? 'glow-mint aura' : ''} ${
        padded ? 'p-6' : ''
      } ${className}`}
    >
      {children}
    </section>
  );
}

export function PanelHeader({
  title,
  subtitle,
  action,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div>
        <h2 className="text-[15px] font-semibold tracking-[-0.02em] text-ink">{title}</h2>
        {subtitle ? <p className="mt-1 text-xs text-steel">{subtitle}</p> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

/* ─────────────────────────────── badges ─────────────────────────────── */

export function Badge({
  children,
  tone = 'neutral',
  className = '',
}: {
  children: ReactNode;
  tone?: 'neutral' | 'mint' | 'coral' | 'steel' | 'outline';
  className?: string;
}) {
  const tones: Record<string, string> = {
    neutral: 'border-edge bg-inset text-steel',
    outline: 'border-edge bg-transparent text-steel',
    mint: 'border-mint/30 bg-mint/10 text-mint',
    coral: 'border-coral/30 bg-coral/10 text-coral',
    steel: 'border-bench/30 bg-bench/10 text-bench',
  };
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] ${tones[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

export function StatusPill({ status }: { status: 'DRAFT' | 'LOCKED' }) {
  return status === 'LOCKED' ? (
    <span className="inline-flex items-center gap-2 rounded-full border border-mint/30 bg-mint/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-mint">
      <span className="h-1.5 w-1.5 rounded-full bg-mint shadow-[0_0_8px_rgba(0,230,118,0.9)]" />
      Locked &amp; Live
    </span>
  ) : (
    <span className="inline-flex items-center gap-2 rounded-full border border-edge bg-inset px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-steel">
      <span className="h-1.5 w-1.5 rounded-full bg-steel" />
      Draft
    </span>
  );
}

/** Colored +/- percentage with tabular numerals. */
export function Delta({
  value,
  suffix = '%',
  dp = 2,
  className = '',
  size = 'md',
}: {
  value: number | null;
  suffix?: string;
  dp?: number;
  className?: string;
  size?: 'sm' | 'md' | 'lg' | 'hero';
}) {
  if (value === null || !Number.isFinite(value)) {
    return <span className={`num text-steel ${className}`}>—</span>;
  }
  const positive = value > 0;
  const flat = Math.abs(value) < 0.005;
  const color = flat ? 'text-steel' : positive ? 'text-mint' : 'text-coral';
  const sizes = { sm: 'text-xs', md: 'text-sm', lg: 'text-lg', hero: 'text-[32px] leading-none' };
  const sign = flat ? '' : positive ? '+' : '−';
  return (
    <span className={`num font-semibold ${sizes[size]} ${color} ${className}`}>
      {sign}
      {Math.abs(value).toFixed(dp)}
      {suffix}
    </span>
  );
}

/* ─────────────────────────────── modal ──────────────────────────────── */

export function Modal({
  open,
  onClose,
  title,
  children,
  footer,
  width = 'max-w-lg',
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
  width?: string;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
      <button
        type="button"
        aria-label="Close dialog"
        onClick={onClose}
        className="absolute inset-0 bg-black/70 backdrop-blur-[2px]"
      />
      <div
        role="dialog"
        aria-modal="true"
        className={`relative w-full ${width} overflow-hidden rounded-2xl border border-edge bg-panel shadow-[0_24px_80px_rgba(0,0,0,0.6)]`}
      >
        <div className="flex items-center justify-between border-b border-edge px-6 py-4">
          <h3 className="text-[15px] font-semibold tracking-[-0.02em] text-ink">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            className="focus-ring rounded-lg p-1.5 text-steel transition-colors hover:bg-inset hover:text-ink"
            aria-label="Close"
          >
            <X size={16} />
          </button>
        </div>
        <div className="px-6 py-5 text-sm text-steel">{children}</div>
        {footer ? (
          <div className="flex justify-end gap-3 border-t border-edge bg-inset/50 px-6 py-4">
            {footer}
          </div>
        ) : null}
      </div>
    </div>
  );
}

/* ─────────────────────────────── misc ──────────────────────────────── */

export function FieldLabel({ children, hint }: { children: ReactNode; hint?: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-2">
      <label className="text-[10px] font-semibold uppercase tracking-[0.14em] text-steel">
        {children}
      </label>
      {hint ? <span className="text-[10px] text-steel/70">{hint}</span> : null}
    </div>
  );
}

export function EmptyState({
  title,
  body,
  action,
}: {
  title: string;
  body: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-edge bg-panel/50 px-8 py-14 text-center">
      <p className="text-sm font-semibold text-ink">{title}</p>
      <p className="max-w-md text-xs leading-relaxed text-steel">{body}</p>
      {action}
    </div>
  );
}