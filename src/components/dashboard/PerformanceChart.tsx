import { useMemo } from 'react';
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useStudio } from '../../state/StudioContext';
import { benchmarkShort, buildSeries, type SeriesPoint } from '../../utils/derive';
import { fmtDate, fmtPts, fmtPct } from '../../utils/format';
import { Panel, PanelHeader } from '../ui/Panel';

type TipPayload = { active?: boolean; payload?: Array<{ payload: SeriesPoint }> };

function ChartTooltip(props: unknown) {
  const { active, payload } = props as TipPayload;
  if (!active || !payload || payload.length === 0) return null;
  const p = payload[0].payload;
  return (
    <div className="rounded-xl border border-edge bg-[#0D1118]/95 px-4 py-3 shadow-[0_18px_50px_rgba(0,0,0,0.55)]">
      <div className="flex items-center gap-2">
        <span className="num text-[10px] font-semibold uppercase tracking-[0.14em] text-mint">
          {p.label}
        </span>
        <span className="num text-[10px] text-steel">{fmtDate(p.dateISO)}</span>
      </div>
      <div className="mt-2.5 space-y-1.5">
        <div className="flex items-center justify-between gap-6">
          <span className="flex items-center gap-2 text-[10px] text-steel">
            <span className="h-[3px] w-4 rounded-full bg-mint" /> Custom Index
          </span>
          <span className="num text-xs font-semibold text-ink">{fmtPts(p.indexLevel)}</span>
        </div>
        <div className="flex items-center justify-between gap-6">
          <span className="flex items-center gap-2 text-[10px] text-steel">
            <span className="h-[3px] w-4 rounded-full border-t-2 border-dashed border-bench" />{' '}
            Normalized Benchmark
          </span>
          <span className="num text-xs font-semibold text-ink">{fmtPts(p.benchLevel)}</span>
        </div>
        <div className="flex items-center justify-between gap-6 border-t border-edge pt-1.5">
          <span className="text-[10px] text-steel">Net alpha spread</span>
          <span
            className={`num text-xs font-semibold ${
              p.alphaPct >= 0 ? 'text-mint' : 'text-coral'
            }`}
          >
            {fmtPct(p.alphaPct)}
          </span>
        </div>
      </div>
    </div>
  );
}

export function PerformanceChart() {
  const { activeIndex } = useStudio();
  const series = useMemo(() => buildSeries(activeIndex), [activeIndex]);

  const axis = useMemo(() => {
    const values = series.flatMap((p) => [p.indexLevel, p.benchLevel]);
    const min = Math.min(...values);
    const max = Math.max(...values);
    const pad = Math.max((max - min) * 0.25, 6);
    const rawMin = min - pad;
    const rawMax = max + pad;

    // Snap the axis to a "nice" step so the tick labels read like real index
    // levels (980, 1,000, 1,020 …) instead of fractional auto-ticks.
    const target = Math.max(rawMax - rawMin, 1) / 4;
    const candidates = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000];
    const step = candidates.find((c) => c >= target) ?? 1000;
    const lo = Math.floor(rawMin / step) * step;
    const hi = Math.ceil(rawMax / step) * step;

    const ticks: number[] = [];
    for (let v = lo; v <= hi + step / 1000; v += step) ticks.push(v);

    return { domain: [lo, hi] as [number, number], ticks };
  }, [series]);

  return (
    <Panel>
      <PanelHeader
        title="Custom Index vs. Normalized Benchmark"
        subtitle="Both series are rebased to 1,000.00 points at Week 0 (Launch)"
        action={
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-2 text-[10px] text-steel">
              <span className="h-[3px] w-6 rounded-full bg-mint" /> Custom Index
            </span>
            <span className="flex items-center gap-2 text-[10px] text-steel">
              <span className="h-0 w-6 border-t-2 border-dashed border-bench" />{' '}
              {benchmarkShort(activeIndex)}
            </span>
          </div>
        }
      />

      <div className="mt-6 h-[320px] w-full">
        <ResponsiveContainer width="100%" height={320}>
          <ComposedChart data={series} margin={{ top: 8, right: 20, bottom: 4, left: 0 }}>
            <defs>
              <linearGradient id="a2MintFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#00E676" stopOpacity={0.22} />
                <stop offset="70%" stopColor="#00E676" stopOpacity={0.04} />
                <stop offset="100%" stopColor="#00E676" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="#1B2130" strokeDasharray="2 4" vertical={false} />
            <XAxis
              dataKey="label"
              tick={{ fill: '#8A94A6', fontSize: 11, fontFamily: 'JetBrains Mono Variable, monospace' }}
              axisLine={{ stroke: '#242A38' }}
              tickLine={false}
              tickMargin={10}
            />
            <YAxis
              domain={axis.domain}
              ticks={axis.ticks}
              tick={{ fill: '#8A94A6', fontSize: 11, fontFamily: 'JetBrains Mono Variable, monospace' }}
              axisLine={false}
              tickLine={false}
              width={52}
              tickFormatter={(v: number) => v.toFixed(0)}
            />
            <Tooltip
              content={<ChartTooltip />}
              cursor={{ stroke: '#2C3446', strokeWidth: 1, strokeDasharray: '3 3' }}
            />
            <Area
              type="monotone"
              dataKey="indexLevel"
              stroke="#00E676"
              strokeWidth={3}
              fill="url(#a2MintFill)"
              dot={false}
              activeDot={{ r: 5, fill: '#00E676', stroke: '#090B0E', strokeWidth: 2 }}
              isAnimationActive={false}
            />
            <Line
              type="monotone"
              dataKey="benchLevel"
              stroke="#64748B"
              strokeWidth={2}
              strokeDasharray="5 5"
              dot={false}
              activeDot={{ r: 4, fill: '#64748B', stroke: '#090B0E', strokeWidth: 2 }}
              isAnimationActive={false}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </Panel>
  );
}