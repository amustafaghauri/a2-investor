/** Display formatting for the studio. All financial figures use tabular numerals. */

const INT = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });

function fixed(value: number, dp: number): string {
  if (!Number.isFinite(value)) return '—';
  return value.toLocaleString('en-US', {
    minimumFractionDigits: dp,
    maximumFractionDigits: dp,
  });
}

/** Plain grouped number with a fixed decimal count: 1,052.27 */
export function fmtNum(value: number | null | undefined, dp = 2): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  return fixed(value, dp);
}

/** Index points: 1,052.27 */
export function fmtPts(value: number | null | undefined): string {
  return fmtNum(value, 2);
}

/** Percent from a percent-unit value (5.23 → "+5.23%"), signed by default. */
export function fmtPct(
  value: number | null | undefined,
  opts: { signed?: boolean; dp?: number } = {},
): string {
  const { signed = true, dp = 2 } = opts;
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  const body = fixed(Math.abs(value), dp);
  if (value < 0) return `-${body}%`;
  if (signed && value > 0) return `+${body}%`;
  return `${body}%`;
}

/** Basis points: "+93 bps" */
export function fmtBps(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  const dp = Math.abs(value) >= 10 ? 0 : 1;
  const body = fixed(Math.abs(value), dp);
  if (value < 0) return `-${body} bps`;
  if (value > 0) return `+${body} bps`;
  return `${body} bps`;
}

/** PKR price: "PKR 365.00" */
export function fmtPkr(value: number | null | undefined, withPrefix = true): string {
  const body = fmtNum(value, 2);
  return withPrefix && body !== '—' ? `PKR ${body}` : body;
}

/** Weight: 24.40 */
export function fmtWeight(value: number | null | undefined): string {
  return fmtNum(value, 2);
}

/** ISO date → "04 Dec 2026" (parsed as a local date, never UTC-shifted). */
export function fmtDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = parseISO(iso);
  if (!d) return iso;
  return d.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

/** ISO date → "Fri 04 Dec 2026" */
export function fmtDateWithDay(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = parseISO(iso);
  if (!d) return iso;
  return d.toLocaleDateString('en-GB', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function parseISO(iso: string): Date | null {
  if (!iso) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return Number.isNaN(d.getTime()) ? null : d;
}

/** Today as an ISO date string in local time. */
export function todayISO(): string {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
}

/** Parses free text into a finite number, falling back safely. */
export function toNumber(value: string | number, fallback = 0): number {
  const n = typeof value === 'number' ? value : Number(String(value).replace(/,/g, ''));
  return Number.isFinite(n) ? n : fallback;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Big integer-ish counts in the header, e.g. 1,204 */
export function fmtInt(value: number): string {
  return INT.format(value);
}

/** Title-case a ticker for display badges. */
export function tickerOf(ticker: string): string {
  return ticker.trim().toUpperCase();
}