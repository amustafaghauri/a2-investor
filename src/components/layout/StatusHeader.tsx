import { useMemo } from 'react';
import { CalendarDays, Layers, TrendingUp, type LucideIcon } from 'lucide-react';
import { useStudio } from '../../state/StudioContext';
import { benchmarkShort, buildSummary } from '../../utils/derive';
import { fmtDate } from '../../utils/format';
import { Badge, StatusPill } from '../ui/Panel';

function StatChip({
  icon: Icon,
  label,
  value,
  className = '',
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  className?: string;
}) {
  return (
    <div
      title={label}
      className={`items-center gap-2 rounded-xl border border-edge bg-inset px-2.5 py-1.5 ${className}`}
    >
      <Icon size={12} className="shrink-0 text-steel" />
      <div className="leading-none">
        <div className="text-[7px] font-semibold uppercase tracking-[0.16em] text-steel">
          {label}
        </div>
        <div className="num mt-1 text-[11px] font-semibold leading-none text-ink">{value}</div>
      </div>
    </div>
  );
}

/** Compact date-only chip — used when the header is tight. */
function DateChip({ date }: { date: string }) {
  return (
    <div
      title="Latest logged week"
      className="flex items-center gap-2 rounded-xl border border-edge bg-inset px-2.5 py-2"
    >
      <CalendarDays size={12} className="shrink-0 text-steel" />
      <span className="num text-[11px] font-semibold text-ink">{date}</span>
    </div>
  );
}

export function StatusHeader() {
  const { activeIndex } = useStudio();
  const summary = useMemo(() => buildSummary(activeIndex), [activeIndex]);
  const latest = summary.hasData
    ? fmtDate(summary.latestDate)
    : `Launch ${fmtDate(activeIndex.launchDate)}`;

  return (
    <header className="flex h-[72px] shrink-0 items-center justify-between gap-4 border-b border-edge bg-panel/70 px-8">
      <div className="flex min-w-0 flex-1 items-center gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 items-center gap-3">
            <h1 className="min-w-0 flex-1 truncate text-[17px] font-bold tracking-[-0.02em] text-ink">
              {activeIndex.name}
            </h1>
            {/* Kept out of the way on tight widths — the benchmark is also
                headlined in the KPI cards and the chart legend. */}
            <Badge tone="steel" className="shrink-0 max-lg:hidden">
              vs. {benchmarkShort(activeIndex)}
            </Badge>
          </div>
          <p className="mt-1 truncate text-[11px] text-steel">{activeIndex.subtitle}</p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <StatChip
          icon={Layers}
          label="Constituents"
          value={String(activeIndex.constituents.length)}
          className="hidden 2xl:flex"
        />
        <StatChip
          icon={TrendingUp}
          label="Weeks Logged"
          value={String(activeIndex.snapshots.length)}
          className="hidden 2xl:flex"
        />
        <div className="2xl:hidden">
          <DateChip date={latest} />
        </div>
        <div className="hidden 2xl:flex">
          <StatChip icon={CalendarDays} label="Latest Logged Week" value={latest} className="flex" />
        </div>
        <StatusPill status={activeIndex.status} />
      </div>
    </header>
  );
}