import { useMemo } from 'react';
import { Crown } from 'lucide-react';
import { useStudio } from '../../state/StudioContext';
import { buildLeaderboard } from '../../utils/derive';
import { fmtDate, fmtPct, fmtPts } from '../../utils/format';
import { Badge, Delta, Panel, PanelHeader } from '../ui/Panel';

export function Leaderboard() {
  const { state, activeIndex, setActiveIndex } = useStudio();
  const rows = useMemo(() => buildLeaderboard(state), [state]);
  const maxAlpha = useMemo(
    () => Math.max(0.01, ...rows.map((r) => Math.abs(r.alphaPct ?? 0))),
    [rows],
  );

  return (
    <Panel>
      <PanelHeader
        title="Multi-Index Leaderboard"
        subtitle="Every saved thematic index, ranked by cumulative net alpha"
        action={<Badge tone="mint">{rows.length} index{rows.length === 1 ? '' : 'es'}</Badge>}
      />

      <div className="mt-5 space-y-2">
        {rows.map((row, i) => {
          const active = row.id === activeIndex.id;
          const alpha = row.alphaPct;
          return (
            <button
              key={row.id}
              type="button"
              onClick={() => setActiveIndex(row.id)}
              className={`focus-ring flex w-full items-center gap-4 rounded-xl border px-4 py-3 text-left transition-all duration-150 ${
                active
                  ? 'border-mint/30 bg-mint/[0.07]'
                  : 'border-edge bg-inset/40 hover:border-[#313A4C] hover:bg-inset/70'
              }`}
            >
              <span
                className={`num flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                  i === 0
                    ? 'border border-mint/40 bg-mint/15 text-mint'
                    : 'border border-edge bg-inset text-steel'
                }`}
              >
                {i + 1}
              </span>

              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2">
                  <span className="truncate text-[13px] font-semibold text-ink">{row.name}</span>
                  {i === 0 && alpha !== null ? (
                    <Crown size={12} className="shrink-0 text-mint" />
                  ) : null}
                </span>
                <span className="num mt-1 flex items-center gap-2 text-[9px] uppercase tracking-[0.12em] text-steel">
                  <span>{row.versionLabel}</span>
                  <span className="h-1 w-1 rounded-full bg-steel/50" />
                  <span>{row.benchmarkShort}</span>
                  <span className="h-1 w-1 rounded-full bg-steel/50" />
                  <span>
                    {row.weeks} week{row.weeks === 1 ? '' : 's'}
                  </span>
                  <span className="h-1 w-1 rounded-full bg-steel/50" />
                  <span>{row.latestDate ? fmtDate(row.latestDate) : 'not tracked'}</span>
                </span>
              </span>

              <span className="shrink-0 text-right">
                <Delta value={alpha} size="md" />
                <span className="num mt-1 block text-[9px] text-steel">
                  idx {row.indexCumPct === null ? '—' : fmtPct(row.indexCumPct)} · bench{' '}
                  {row.benchCumPct === null ? '—' : fmtPct(row.benchCumPct)}
                </span>
              </span>

              <span className="hidden w-24 shrink-0 md:block">
                <span className="block h-1.5 w-full overflow-hidden rounded-full bg-edge">
                  <span
                    className={`block h-full rounded-full ${
                      (alpha ?? 0) >= 0 ? 'bg-mint' : 'bg-coral'
                    }`}
                    style={{
                      width: `${Math.min(100, (Math.abs(alpha ?? 0) / maxAlpha) * 100)}%`,
                    }}
                  />
                </span>
                <span className="num mt-1 block text-right text-[9px] text-steel">
                  {row.indexLevel === null ? 'no closes' : `${fmtPts(row.indexLevel)} pts`}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </Panel>
  );
}