import { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, ChevronsUpDown } from 'lucide-react';
import { useStudio } from '../../state/StudioContext';
import { buildConstituentRows, weightInfo, type ConstituentRow } from '../../utils/derive';
import { fmtPkr, fmtWeight } from '../../utils/format';
import { Badge, Delta, Panel, PanelHeader } from '../ui/Panel';

type SortKey =
  | 'ticker'
  | 'company'
  | 'weightPct'
  | 'launchPrice'
  | 'latestPrice'
  | 'cumDiv'
  | 'totalReturnPct'
  | 'contributionPct';

type Column = {
  key: SortKey;
  label: string;
  align: 'left' | 'right';
  numeric?: boolean;
};

const COLUMNS: Column[] = [
  { key: 'ticker', label: 'Ticker', align: 'left' },
  { key: 'company', label: 'Company', align: 'left' },
  { key: 'weightPct', label: 'Frozen Weight %', align: 'right', numeric: true },
  { key: 'launchPrice', label: 'Launch P₀ (PKR)', align: 'right', numeric: true },
  { key: 'latestPrice', label: 'Latest Price (PKR)', align: 'right', numeric: true },
  { key: 'cumDiv', label: 'Cum. Div (PKR)', align: 'right', numeric: true },
  { key: 'totalReturnPct', label: 'Total Return %', align: 'right', numeric: true },
  { key: 'contributionPct', label: 'Total Index Contribution %', align: 'right', numeric: true },
];

export function ConstituentTable() {
  const { activeIndex } = useStudio();
  const rows = useMemo(() => buildConstituentRows(activeIndex), [activeIndex]);
  const info = useMemo(() => weightInfo(activeIndex), [activeIndex]);
  const [sort, setSort] = useState<{ key: SortKey; dir: 'asc' | 'desc' }>({
    key: 'weightPct',
    dir: 'desc',
  });

  const sorted = useMemo(() => {
    const copy = [...rows];
    copy.sort((a, b) => {
      const av = a[sort.key];
      const bv = b[sort.key];
      if (typeof av === 'string' || typeof bv === 'string') {
        return sort.dir === 'asc'
          ? String(av).localeCompare(String(bv))
          : String(bv).localeCompare(String(av));
      }
      return sort.dir === 'asc' ? (av as number) - (bv as number) : (bv as number) - (av as number);
    });
    return copy;
  }, [rows, sort]);

  const totals = useMemo(
    () =>
      rows.reduce(
        (acc, r) => ({
          weightPct: acc.weightPct + r.weightPct,
          contributionPct: acc.contributionPct + r.contributionPct,
        }),
        { weightPct: 0, contributionPct: 0 },
      ),
    [rows],
  );

  function toggleSort(key: SortKey) {
    setSort((prev) => (prev.key === key ? { key, dir: prev.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'desc' }));
  }

  return (
    <Panel padded={false} className="overflow-hidden">
      <div className="px-6 pt-6">
        <PanelHeader
          title="Constituent Breakdown"
          subtitle={`Frozen launch weights · total return and index contribution since ${activeIndex.launchDate}`}
          action={
            <Badge tone={info.frozen ? 'mint' : 'neutral'}>
              {info.frozen ? 'W₀ frozen' : 'W₀ live (draft)'}
            </Badge>
          }
        />
      </div>

      <div className="mt-5 overflow-x-auto">
        <table className="w-full min-w-[860px] border-collapse">
          <thead>
            <tr className="border-y border-edge bg-inset/40">
              {COLUMNS.map((col) => {
                const active = sort.key === col.key;
                return (
                  <th
                    key={col.key}
                    scope="col"
                    className={`px-2.5 py-2.5 ${col.align === 'right' ? 'text-right' : 'text-left'}`}
                  >
                    <button
                      type="button"
                      onClick={() => toggleSort(col.key)}
                      className={`focus-ring inline-flex items-center gap-1.5 rounded-md text-[9px] font-semibold uppercase tracking-[0.13em] transition-colors ${
                        active ? 'text-mint' : 'text-steel hover:text-ink'
                      }`}
                    >
                      {col.label}
                      {active ? (
                        sort.dir === 'asc' ? (
                          <ArrowUp size={11} />
                        ) : (
                          <ArrowDown size={11} />
                        )
                      ) : (
                        <ChevronsUpDown size={11} className="opacity-50" />
                      )}
                    </button>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {sorted.map((row) => (
              <Row key={row.id} row={row} />
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t border-edge bg-inset/30">
              <td className="px-2.5 py-2.5 text-[10px] font-semibold uppercase tracking-[0.13em] text-steel">
                Totals
              </td>
              <td />
              <td className="num px-2.5 py-2.5 text-right text-sm font-semibold text-ink">
                {fmtWeight(totals.weightPct)}%
              </td>
              <td colSpan={4} />
              <td className="num px-2.5 py-2.5 text-right text-sm font-semibold">
                <Delta value={totals.contributionPct} />
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </Panel>
  );
}

function Row({ row }: { row: ConstituentRow }) {
  return (
    <tr className="border-b border-edge/60 transition-colors last:border-0 hover:bg-white/[0.02]">
      <td className="px-2.5 py-3">
        <span className="num inline-flex items-center rounded-md border border-edge bg-inset px-1.5 py-1 text-[11px] font-semibold text-ink">
          {row.ticker}
        </span>
      </td>
      <td className="px-2.5 py-3">
        <div className="max-w-[190px] truncate text-[12px] text-steel">{row.company}</div>
      </td>
      <td className="num px-2.5 py-3 text-right text-[12px] font-semibold text-ink">
        {fmtWeight(row.weightPct)}%
      </td>
      <td className="num px-2.5 py-3 text-right text-[12px] text-steel">
        {fmtPkr(row.launchPrice, false)}
      </td>
      <td className="num px-2.5 py-3 text-right text-[12px] text-ink">
        {fmtPkr(row.latestPrice, false)}
      </td>
      <td className="num px-2.5 py-3 text-right text-[12px] text-steel">
        {row.cumDiv > 0 ? fmtPkr(row.cumDiv, false) : '—'}
      </td>
      <td className="px-2.5 py-3 text-right">
        <Delta value={row.totalReturnPct} size="sm" />
      </td>
      <td className="px-2.5 py-3 text-right">
        <Delta value={row.contributionPct} size="sm" dp={2} />
      </td>
    </tr>
  );
}