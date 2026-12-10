import { useMemo, type ReactNode } from 'react';
import { Activity, BarChart3, Sparkles, Target } from 'lucide-react';
import { useStudio } from '../../state/StudioContext';
import { benchmarkShort, buildSummary } from '../../utils/derive';
import { fmtBps, fmtPts, fmtPct } from '../../utils/format';
import { Badge, Delta } from '../ui/Panel';

function KpiShell({
  icon,
  label,
  children,
  accent = false,
}: {
  icon: ReactNode;
  label: string;
  children: ReactNode;
  accent?: boolean;
}) {
  return (
    <div
      className={`glass relative overflow-hidden rounded-2xl border p-5 ${
        accent ? 'border-mint/25 glow-mint' : 'border-edge'
      }`}
    >
      <div className="flex items-center gap-2">
        <span
          className={`flex h-7 w-7 items-center justify-center rounded-lg border ${
            accent ? 'border-mint/30 bg-mint/10 text-mint' : 'border-edge bg-inset text-steel'
          }`}
        >
          {icon}
        </span>
        <span className="text-[9px] font-semibold uppercase tracking-[0.18em] text-steel">
          {label}
        </span>
      </div>
      <div className="mt-4">{children}</div>
    </div>
  );
}

export function KpiCards() {
  const { activeIndex } = useStudio();
  const s = useMemo(() => buildSummary(activeIndex), [activeIndex]);
  const mover = s.topMover;

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {/* 1 — custom index level */}
      <KpiShell icon={<BarChart3 size={14} />} label="Current Index Level">
        <div className="flex items-baseline gap-2">
          <span className="num text-[28px] font-semibold leading-none text-ink">
            {fmtPts(s.indexLevel)}
          </span>
          <span className="num text-xs text-steel">pts</span>
        </div>
        <div className="mt-3 flex items-center gap-2">
          <Badge tone={s.indexCumPct >= 0 ? 'mint' : 'coral'}>
            {fmtPct(s.indexCumPct)} since launch
          </Badge>
          {s.hasData && s.weeklyIndexPct !== null ? (
            <span className="text-[10px] text-steel">
              wk {s.latestWeek}: <Delta value={s.weeklyIndexPct} size="sm" />
            </span>
          ) : null}
        </div>
      </KpiShell>

      {/* 2 — benchmark level */}
      <KpiShell icon={<Activity size={14} />} label={`Benchmark · ${benchmarkShort(activeIndex)}`}>
        <div className="flex items-baseline gap-2">
          <span className="num text-[28px] font-semibold leading-none text-ink">
            {fmtPts(s.benchLevel)}
          </span>
          <span className="num text-xs text-steel">pts</span>
        </div>
        <div className="mt-3 flex items-center gap-2">
          <Badge tone="steel">{fmtPct(s.benchCumPct)} since launch</Badge>
          {s.hasData && s.weeklyBenchPct !== null ? (
            <span className="text-[10px] text-steel">
              wk {s.latestWeek}: <Delta value={s.weeklyBenchPct} size="sm" />
            </span>
          ) : null}
        </div>
      </KpiShell>

      {/* 3 — net alpha */}
      <KpiShell icon={<Target size={14} />} label="Net Alpha vs. Benchmark" accent>
        <div className="flex items-baseline gap-2">
          <Delta value={s.alphaPct} size="hero" dp={2} />
        </div>
        <div className="mt-3">
          <Badge tone={s.alphaPct >= 0 ? 'mint' : 'coral'}>
            {s.alphaPct >= 0 ? 'Outperforming' : 'Underperforming'} {benchmarkShort(activeIndex)}
          </Badge>
        </div>
      </KpiShell>

      {/* 4 — latest week top mover */}
      <KpiShell icon={<Sparkles size={14} />} label="Latest Week Top Mover">
        {mover ? (
          <>
            <div className="flex items-center gap-2">
              <span className="num rounded-lg border border-mint/30 bg-mint/10 px-2.5 py-1 text-sm font-semibold text-mint">
                {mover.ticker}
              </span>
              <Delta value={mover.weekReturnPct} size="md" />
            </div>
            <div className="mt-3 flex items-center gap-2">
              <Badge tone={mover.contributionBps >= 0 ? 'mint' : 'coral'}>
                {fmtBps(mover.contributionBps)} index contribution
              </Badge>
            </div>
            <p className="mt-2 truncate text-[10px] text-steel">{mover.company}</p>
          </>
        ) : (
          <div className="flex h-[72px] items-center">
            <p className="text-xs leading-relaxed text-steel">
              No weekly closes logged yet. Head to the{' '}
              <span className="text-ink">Weekly Logger</span> to record the first close.
            </p>
          </div>
        )}
      </KpiShell>
    </div>
  );
}