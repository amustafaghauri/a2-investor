import type { ReactNode } from 'react';
import type { IndexRecord, PriceEntry, WeeklySnapshot } from '../../types';
import { priceOf } from '../../utils/derive';
import { fmtDate, fmtPkr } from '../../utils/format';
import { DateInput, NumberInput } from '../ui/Inputs';
import { Badge } from '../ui/Panel';

function priceLabel(prev: number, next: number): string {
  if (prev === 0 && next === 0) return '—';
  return `${fmtPkr(prev, false)} → ${fmtPkr(next, false)}`;
}

export function SnapshotEditor({
  index,
  draft,
  weekLabel,
  onChange,
  readOnly = false,
  footer,
}: {
  index: IndexRecord;
  draft: WeeklySnapshot;
  weekLabel: string;
  onChange: (next: WeeklySnapshot) => void;
  readOnly?: boolean;
  footer?: ReactNode;
}) {
  const prevSnap = index.snapshots[draft.weekNumber - 2];

  function setPrice(id: string, patch: Partial<PriceEntry>) {
    const current = draft.prices[id] ?? { close: 0, cumDiv: 0, adjFactor: 1 };
    onChange({
      ...draft,
      prices: { ...draft.prices, [id]: { ...current, ...patch } },
    });
  }

  return (
    <div className="rounded-xl border border-edge bg-inset/30">
      {/* header fields */}
      <div className="grid grid-cols-1 gap-4 border-b border-edge px-5 py-4 md:grid-cols-3">
        <div>
          <div className="text-[9px] font-semibold uppercase tracking-[0.14em] text-steel">
            Week #
          </div>
          <div className="num mt-1.5 flex h-10 items-center rounded-lg border border-edge bg-inset px-3 text-sm text-ink">
            {weekLabel}
          </div>
        </div>
        <div>
          <div className="text-[9px] font-semibold uppercase tracking-[0.14em] text-steel">
            Week Ending Date
          </div>
          <div className="mt-1.5">
            <DateInput
              value={draft.weekEnding}
              disabled={readOnly}
              ariaLabel="Week ending date"
              onChange={(v) => onChange({ ...draft, weekEnding: v })}
            />
          </div>
        </div>
        <div>
          <div className="text-[9px] font-semibold uppercase tracking-[0.14em] text-steel">
            Benchmark Closing Value (B)
          </div>
          <div className="mt-1.5">
            <NumberInput
              value={draft.benchmarkClose}
              disabled={readOnly}
              min={0}
              dp={2}
              ariaLabel="Benchmark closing value"
              onChange={(v) => onChange({ ...draft, benchmarkClose: v })}
            />
          </div>
        </div>
      </div>

      {/* constituent inputs */}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[880px] border-collapse">
          <thead>
            <tr className="border-b border-edge bg-inset/30">
              <th className="px-5 py-2.5 text-left text-[9px] font-semibold uppercase tracking-[0.13em] text-steel">
                Ticker
              </th>
              <th className="px-3 py-2.5 text-left text-[9px] font-semibold uppercase tracking-[0.13em] text-steel">
                Company
              </th>
              <th className="px-3 py-2.5 text-left text-[9px] font-semibold uppercase tracking-[0.13em] text-steel">
                Prev Week Close (reference)
              </th>
              <th className="px-3 py-2.5 text-left text-[9px] font-semibold uppercase tracking-[0.13em] text-mint">
                Closing Price (PKR)
              </th>
              <th className="px-3 py-2.5 text-left text-[9px] font-semibold uppercase tracking-[0.13em] text-mint">
                Cumulative Cash Dividend (PKR)
              </th>
              <th className="px-3 py-2.5 text-left text-[9px] font-semibold uppercase tracking-[0.13em] text-mint">
                Adj. Factor
              </th>
            </tr>
          </thead>
          <tbody>
            {index.constituents.map((c) => {
              const entry = priceOf(draft, c.id);
              const prevEntry = prevSnap
                ? priceOf(prevSnap, c.id)
                : { close: c.launchPrice, cumDiv: 0, adjFactor: 1 };
              return (
                <tr key={c.id} className="border-b border-edge/50 last:border-0">
                  <td className="px-5 py-3">
                    <span className="num text-xs font-semibold text-ink">{c.ticker}</span>
                  </td>
                  <td className="px-3 py-3 text-xs text-steel">{c.company}</td>
                  <td className="num px-3 py-3 text-xs text-steel">
                    {prevSnap ? priceLabel(prevEntry.close, entry.close) : `launch ${fmtPkr(c.launchPrice, false)}`}
                  </td>
                  <td className="px-3 py-3">
                    <NumberInput
                      value={entry.close}
                      disabled={readOnly}
                      min={0}
                      dp={2}
                      compact
                      ariaLabel={`${c.ticker} closing price`}
                      onChange={(v) => setPrice(c.id, { close: v })}
                      className="w-[120px]"
                    />
                  </td>
                  <td className="px-3 py-3">
                    <NumberInput
                      value={entry.cumDiv}
                      disabled={readOnly}
                      min={0}
                      dp={2}
                      compact
                      ariaLabel={`${c.ticker} cumulative cash dividend`}
                      onChange={(v) => setPrice(c.id, { cumDiv: v })}
                      className="w-[120px]"
                    />
                  </td>
                  <td className="px-3 py-3">
                    <NumberInput
                      value={entry.adjFactor}
                      disabled={readOnly}
                      min={0.0001}
                      dp={2}
                      compact
                      ariaLabel={`${c.ticker} adjustment factor`}
                      onChange={(v) => setPrice(c.id, { adjFactor: v > 0 ? v : 1 })}
                      className="w-[100px]"
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {footer ? <div className="border-t border-edge px-5 py-4">{footer}</div> : null}
    </div>
  );
}

export function SnapshotMeta({ snapshot }: { snapshot: WeeklySnapshot }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Badge tone="neutral">
        {snapshot.weekEnding ? fmtDate(snapshot.weekEnding) : 'no date'}
      </Badge>
      <Badge tone="steel">
        B{' '}
        {snapshot.benchmarkClose.toLocaleString('en-US', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })}
      </Badge>
      <Badge tone="outline">{Object.keys(snapshot.prices).length} names</Badge>
    </div>
  );
}