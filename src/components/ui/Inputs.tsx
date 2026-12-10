import {
  useEffect,
  useRef,
  useState,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
} from 'react';
import { ChevronDown, Minus, Plus } from 'lucide-react';
import { clamp } from '../../utils/format';

/* ─────────────────────────── number input ───────────────────────────── */

function display(value: number, dp: number | undefined): string {
  if (!Number.isFinite(value)) return '';
  return dp === undefined ? String(value) : value.toFixed(dp);
}

export function NumberInput({
  value,
  onChange,
  min,
  max,
  dp,
  prefix,
  suffix,
  align = 'right',
  className = '',
  disabled = false,
  ariaLabel,
  placeholder,
  compact = false,
}: {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  dp?: number;
  prefix?: ReactNode;
  suffix?: ReactNode;
  align?: 'left' | 'right';
  className?: string;
  disabled?: boolean;
  ariaLabel?: string;
  placeholder?: string;
  compact?: boolean;
}) {
  const [text, setText] = useState(() => display(value, dp));
  const focused = useRef(false);

  useEffect(() => {
    if (!focused.current) setText(display(value, dp));
  }, [value, dp]);

  const commit = (raw: string) => {
    setText(raw);
    const cleaned = raw.replace(/[^0-9.\-]/g, '');
    if (cleaned === '' || cleaned === '-' || cleaned === '.' || cleaned === '-.') return;
    const n = Number(cleaned);
    if (!Number.isFinite(n)) return;
    let next = n;
    if (min !== undefined) next = Math.max(min, next);
    if (max !== undefined) next = Math.min(max, next);
    onChange(next);
  };

  return (
    <div
      className={`flex items-center gap-1.5 rounded-lg border border-edge bg-inset px-2.5 transition-colors focus-within:border-mint/40 ${
        compact ? 'h-8' : 'h-10'
      } ${disabled ? 'opacity-40' : ''} ${className}`}
    >
      {prefix ? <span className="num shrink-0 text-xs text-steel">{prefix}</span> : null}
      <input
        type="text"
        inputMode="decimal"
        aria-label={ariaLabel}
        placeholder={placeholder}
        value={text}
        disabled={disabled}
        onFocus={() => {
          focused.current = true;
        }}
        onChange={(e) => commit(e.target.value)}
        onBlur={() => {
          focused.current = false;
          setText(display(value, dp));
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
            e.preventDefault();
            const step = e.shiftKey ? 10 : 1;
            const dir = e.key === 'ArrowUp' ? 1 : -1;
            let next = value + dir * step;
            if (min !== undefined) next = Math.max(min, next);
            if (max !== undefined) next = Math.min(max, next);
            setText(display(next, dp));
            onChange(next);
          }
        }}
        className={`num w-full min-w-0 bg-transparent text-sm text-ink outline-none placeholder:text-steel/50 ${
          align === 'right' ? 'text-right' : ''
        }`}
      />
      {suffix ? <span className="num shrink-0 text-xs text-steel">{suffix}</span> : null}
    </div>
  );
}

/** Numeric stepper: [−] value [+] with a typed override in the middle. */
export function NumberStepper({
  value,
  onChange,
  min = 0,
  max = 100,
  step = 1,
  width = 118,
  ariaLabel,
  disabled = false,
}: {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  width?: number;
  ariaLabel?: string;
  disabled?: boolean;
}) {
  const nudge = (dir: number) => onChange(clamp(value + dir * step, min, max));
  return (
    <div
      className="flex h-9 items-center rounded-lg border border-edge bg-inset"
      style={{ width }}
    >
      <button
        type="button"
        aria-label={`Decrease ${ariaLabel ?? ''}`}
        disabled={disabled || value <= min}
        onClick={() => nudge(-1)}
        className="focus-ring flex h-full w-7 shrink-0 items-center justify-center rounded-l-lg text-steel transition-colors hover:bg-white/5 hover:text-ink disabled:opacity-30"
      >
        <Minus size={12} />
      </button>
      <NumberInput
        value={value}
        onChange={(v) => onChange(clamp(v, min, max))}
        min={min}
        max={max}
        dp={0}
        compact
        disabled={disabled}
        ariaLabel={ariaLabel}
        className="h-full border-0 bg-transparent px-0"
      />
      <button
        type="button"
        aria-label={`Increase ${ariaLabel ?? ''}`}
        disabled={disabled || value >= max}
        onClick={() => nudge(1)}
        className="focus-ring flex h-full w-7 shrink-0 items-center justify-center rounded-r-lg text-steel transition-colors hover:bg-white/5 hover:text-ink disabled:opacity-30"
      >
        <Plus size={12} />
      </button>
    </div>
  );
}

/* ──────────────────────────── text input ────────────────────────────── */

export function TextInput({
  value,
  onChange,
  placeholder,
  className = '',
  disabled = false,
  mono = false,
  ariaLabel,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
  mono?: boolean;
  ariaLabel?: string;
}) {
  return (
    <input
      type="text"
      aria-label={ariaLabel}
      value={value}
      disabled={disabled}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
      className={`focus-ring h-10 w-full rounded-lg border border-edge bg-inset px-3 text-sm text-ink outline-none transition-colors placeholder:text-steel/50 focus:border-mint/40 disabled:opacity-40 ${
        mono ? 'num' : ''
      } ${className}`}
    />
  );
}

export function DateInput({
  value,
  onChange,
  className = '',
  disabled = false,
  ariaLabel,
}: {
  value: string;
  onChange: (value: string) => void;
  className?: string;
  disabled?: boolean;
  ariaLabel?: string;
}) {
  return (
    <input
      type="date"
      aria-label={ariaLabel}
      value={value}
      disabled={disabled}
      onChange={(e) => onChange(e.target.value)}
      className={`focus-ring num h-10 w-full rounded-lg border border-edge bg-inset px-3 text-sm text-ink outline-none transition-colors focus:border-mint/40 disabled:opacity-40 ${className}`}
    />
  );
}

/* ─────────────────────────────── select ─────────────────────────────── */

export type SelectOption = { value: string; label: string };

export function SelectInput({
  value,
  onChange,
  options,
  className = '',
  ariaLabel,
  disabled = false,
}: {
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  className?: string;
  ariaLabel?: string;
  disabled?: boolean;
}) {
  return (
    <div className={`relative ${className}`}>
      <select
        aria-label={ariaLabel}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        className="focus-ring h-10 w-full appearance-none rounded-lg border border-edge bg-inset px-3 pr-9 text-sm text-ink outline-none transition-colors focus:border-mint/40 disabled:opacity-40"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value} className="bg-panel text-ink">
            {o.label}
          </option>
        ))}
      </select>
      <ChevronDown
        size={14}
        className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-steel"
      />
    </div>
  );
}

/* ─────────────────────────────── toggle ─────────────────────────────── */

export function Toggle({
  checked,
  onChange,
  label,
  hint,
  disabled = false,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: ReactNode;
  hint?: ReactNode;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="focus-ring flex items-center gap-3 rounded-lg text-left disabled:opacity-40"
    >
      <span
        className={`relative h-5 w-9 shrink-0 rounded-full border transition-colors duration-200 ${
          checked ? 'border-mint/50 bg-mint/70' : 'border-edge bg-inset'
        }`}
      >
        <span
          className={`absolute top-[2px] h-[14px] w-[14px] rounded-full bg-ink transition-transform duration-200 ${
            checked ? 'translate-x-[18px]' : 'translate-x-[2px]'
          }`}
        />
      </span>
      <span>
        <span className="block text-xs font-semibold text-ink">{label}</span>
        {hint ? <span className="block text-[10px] text-steel">{hint}</span> : null}
      </span>
    </button>
  );
}

export type InputProps = InputHTMLAttributes<HTMLInputElement>;
export type SelectProps = SelectHTMLAttributes<HTMLSelectElement>;