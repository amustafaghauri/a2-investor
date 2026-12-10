import { useMemo } from 'react';
import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { useStudio } from '../../state/StudioContext';
import { buildAttribution } from '../../utils/derive';
import { fmtBps, fmtDate, fmtPct } from '../../utils/format';
import { Badge, Delta, Panel, PanelHeader } from '../ui/Panel';

function Callout({
  kind,
  ticker,
  company,
  weekReturnPct,
  contributionBps,
}: {
  kind: 'driver' | 'drag';
  ticker: string;
  company: string;
  weekReturnPct: number;
  contributionBps: number;
}) {
  const isDriver = kind === 'driver';
  return (
    <div
      className={`rounded-xl border p-4 ${
        isDriver
          ? 'border-mint/25 bg-mint/[0.07] glow-mint'
          : 'border-coral/25 bg-coral/[0.06]'
      }`}
    >
      <div className="flex items-center gap-2">
        {isDriver ? (
          <ArrowUpRight size={13} className="text-mint" />
        ) : (
          <ArrowDownRight size={13} className="text-coral" />
        )}
        <span
          className={`text-[9px] font-semibold uppercase tracking-[0.16em] ${
            isDriver ? 'text-mint' : 'text-coral'
          }`}
        >
          {isDriver ? '#1 Top Weekly Driver' : '#1 Biggest Weekly Drag'}
        </span>
      </div>
      <div className="mt-3 flex items-baseline gap-2">
        <span className="num text-lg font-bold text-ink">{ticker}</span>
        <Delta value={weekReturnPct} size="md" />
      </div>
      <p className="mt-1 truncate text-[10px] text-steel">{company}</p>
      <div className="mt-2">
        <Badge tone={isDriver ? 'mint' : 'coral'}>{fmtBps(contributionBps)} to index</Badge>
      </div>
    </div>
  );
}

export function WeeklyDrivers() {
  const { activeIndex } = useStudio();
  const attr = useMemo(
    () =>
      activeIndex.snapshots.length > 0
        ? buildAttribution(activeIndex, activeIndex.snapshots.length)
        : null,
    [activeIndex],
  );

  const maxBps = useMemo(
    () => Math.max(1, ...((attr?.entries ?? []).map((e) => Math.abs(e.contributionBps)))),
    [attr],
  );

  return (
    <Panel>
      <PanelHeader
        title="Weekly Attribution"
        subtitle={
          attr
            ? `Week ${attr.week} · ${fmtDate(attr.weekEnding)} · single-week contributions`
            : 'Single-week contributions (log a close to populate)'
        }
        action={attr ? <Badge tone="neutral">Week {attr.week}</Badge> : null}
      />

      {!attr ? (
        <p className="mt-5 text-xs leading-relaxed text-steel">
          The attribution engine ranks every constituent by its single-week contribution{' '}
          <span className="num text-ink">w(i,t−1) × r(i,t)</span> and surfaces the top driver
          and biggest drag for your weekly shorts. Log a weekly close to activate it.
        </p>
      ) : (
        <>
          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {attr.topDriver ? (
              <Callout
                kind="driver"
                ticker={attr.topDriver.ticker}
                company={attr.topDriver.company}
                weekReturnPct={attr.topDriver.weekReturnPct}
                contributionBps={attr.topDriver.contributionBps}
              />
            ) : (
              <div className="rounded-xl border border-edge bg-inset/40 p-4 text-xs text-steel">
                No constituent contributed positively this week.
              </div>
            )}
            {attr.topDrag ? (
              <Callout
                kind="drag"
                ticker={attr.topDrag.ticker}
                company={attr.topDrag.company}
                weekReturnPct={attr.topDrag.weekReturnPct}
                contributionBps={attr.topDrag.contributionBps}
              />
            ) : (
              <div className="rounded-xl border border-edge bg-inset/40 p-4 text-xs text-steel">
                Nothing dragged the index lower this week.
              </div>
            )}
          </div>

          <div className="mt-5 space-y-1.5">
            {attr.entries.map((e) => (
              <div key={e.id} className="flex items-center gap-3">
                <span className="num w-14 shrink-0 text-[10px] font-semibold text-steel">
                  {e.ticker}
                </span>
                <span className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-edge">
                  <span
                    className={`absolute top-0 h-full rounded-full ${
                      e.contributionBps >= 0 ? 'bg-mint' : 'bg-coral'
                    }`}
                    style={{
                      width: `${(Math.abs(e.contributionBps) / maxBps) * 100}%`,
                      opacity: 0.85,
                    }}
                  />
                </span>
                <span className="num w-12 shrink-0 text-right text-[10px] text-steel">
                  {fmtPct(e.weekReturnPct, { signed: true, dp: 1 })}
                </span>
                <span className="num w-16 shrink-0 text-right text-[10px] font-semibold text-ink">
                  {fmtBps(e.contributionBps)}
                </span>
              </div>
            ))}
          </div>

          <div className="mt-5 space-y-1.5 rounded-xl border border-edge bg-inset/40 px-4 py-3">
            <div className="flex items-center justify-between text-[10px]">
              <span className="uppercase tracking-[0.13em] text-steel">
                Σ single-week contributions
              </span>
              <span className="num font-semibold text-ink">
                {fmtPct(attr.contributionTotalPct)}
              </span>
            </div>
            <div className="flex items-center justify-between text-[10px]">
              <span className="uppercase tracking-[0.13em] text-steel">Index weekly change</span>
              <Delta value={attr.indexWeeklyPct} size="sm" />
            </div>
            {Math.abs(attr.cashEffectBps) >= 0.5 ? (
              <div className="flex items-center justify-between border-t border-edge pt-1.5 text-[10px]">
                <span className="uppercase tracking-[0.13em] text-steel">
                  Dividend cash effect
                </span>
                <span className="num font-semibold text-steel">{fmtBps(attr.cashEffectBps)}</span>
              </div>
            ) : null}
          </div>
        </>
      )}
    </Panel>
  );
}