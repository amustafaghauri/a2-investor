import { useMemo, type RefObject } from 'react';
import type { IndexRecord } from '../../types';
import { benchmarkShort, buildAttribution, buildSeries } from '../../utils/derive';
import { fmtBps, fmtDate, fmtPts, fmtPct } from '../../utils/format';
import { BrandLockup } from '../layout/BrandMark';
import { StaticLineChart } from './StaticLineChart';

export type GraphicRatio = '16:9' | '9:16';

export const CARD_SIZES: Record<
  GraphicRatio,
  { width: number; height: number; label: string; sub: string; pixels: string }
> = {
  '16:9': {
    width: 1280,
    height: 720,
    label: 'YouTube Widescreen',
    sub: '16:9 video overlay card',
    pixels: '1280 × 720',
  },
  '9:16': {
    width: 1080,
    height: 1920,
    label: 'YouTube Shorts / Reels',
    sub: '9:16 vertical background',
    pixels: '1080 × 1920',
  },
};

export type GraphicOptions = {
  showBenchmark: boolean;
  showCallouts: boolean;
  showHeadline: boolean;
  headline: string;
};

export const DISCLAIMER = 'Experimental Weekly Close Educational Model • Not Financial Advice';

function WeekPill({ text, scale = 1 }: { text: string; scale?: number }) {
  return (
    <span
      className="inline-flex items-center rounded-full border border-mint/40 bg-mint/10 font-bold uppercase text-mint"
      style={{
        fontSize: 13 * scale,
        letterSpacing: `${0.2 * scale}em`,
        padding: `${9 * scale}px ${20 * scale}px`,
      }}
    >
      {text}
    </span>
  );
}

function HeroStat({
  label,
  value,
  points,
  color,
  size,
  scale,
}: {
  label: string;
  value: string;
  points: string;
  color: string;
  size: number;
  scale: number;
}) {
  return (
    <div>
      <div
        className="font-semibold uppercase text-steel"
        style={{ fontSize: 12 * scale, letterSpacing: `${0.22 * scale}em` }}
      >
        {label}
      </div>
      <div
        className="num font-bold leading-none"
        style={{ fontSize: size, color, marginTop: 12 * scale }}
      >
        {value}
      </div>
      <div
        className="num font-medium text-steel"
        style={{ fontSize: 16 * scale, marginTop: 10 * scale }}
      >
        {points}
      </div>
    </div>
  );
}

function CalloutChip({
  kind,
  ticker,
  value,
  bps,
  scale,
}: {
  kind: 'winner' | 'loser';
  ticker: string;
  value: string;
  bps: string;
  scale: number;
}) {
  const isWinner = kind === 'winner';
  const color = isWinner ? '#00E676' : '#FF4D4D';
  return (
    <div
      className="flex-1 rounded-2xl"
      style={{
        border: `1px solid ${isWinner ? 'rgba(0,230,118,0.32)' : 'rgba(255,77,77,0.32)'}`,
        background: isWinner ? 'rgba(0,230,118,0.08)' : 'rgba(255,77,77,0.08)',
        padding: `${18 * scale}px ${22 * scale}px`,
      }}
    >
      <div
        className="font-semibold uppercase"
        style={{ fontSize: 11 * scale, letterSpacing: `${0.22 * scale}em`, color }}
      >
        {isWinner ? 'Top Winner' : 'Top Loser'}
      </div>
      <div className="flex items-baseline gap-3" style={{ marginTop: 8 * scale }}>
        <span
          className="num font-bold text-ink"
          style={{ fontSize: 30 * scale }}
        >
          {ticker}
        </span>
        <span className="num font-bold" style={{ fontSize: 24 * scale, color }}>
          {value}
        </span>
      </div>
      <div
        className="num font-medium text-steel"
        style={{ fontSize: 13 * scale, marginTop: 6 * scale }}
      >
        {bps} index contribution
      </div>
    </div>
  );
}

/**
 * The exportable video graphic. Rendered at exact export resolution and
 * captured with `html-to-image` at 2× pixel ratio.
 */
export function GraphicCard({
  index,
  week,
  ratio,
  options,
  cardRef,
}: {
  index: IndexRecord;
  week: number;
  ratio: GraphicRatio;
  options: GraphicOptions;
  cardRef?: RefObject<HTMLDivElement | null>;
}) {
  const size = CARD_SIZES[ratio];
  const vertical = ratio === '9:16';
  const scale = vertical ? 1.25 : 1;

  const series = useMemo(() => buildSeries(index).slice(0, Math.max(week, 0) + 1), [index, week]);
  const attr = useMemo(() => buildAttribution(index, week), [index, week]);
  const point = series[series.length - 1];

  const chartW = size.width - (vertical ? 128 : 112);
  const chartH = vertical ? 520 : 182;

  // Long titles/headlines must never push the disclaimer off the card.
  const clamp2 = {
    display: '-webkit-box',
    WebkitLineClamp: 2,
    WebkitBoxOrient: 'vertical' as const,
    overflow: 'hidden',
  };

  const benchName = benchmarkShort(index);
  const heroIndex = fmtPct(point?.indexCumPct ?? 0);
  const heroBench = fmtPct(point?.benchCumPct ?? 0);
  const heroAlpha = fmtPct(point?.alphaPct ?? 0);
  const alphaColor = (point?.alphaPct ?? 0) >= 0 ? '#00E676' : '#FF4D4D';

  return (
    <div
      ref={cardRef}
      style={{
        width: size.width,
        height: size.height,
        background: '#090B0E',
        padding: vertical ? '72px 64px' : '44px 56px',
        fontFamily: "'Inter Variable', 'Inter', sans-serif",
        overflow: 'hidden',
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
      }}
    >
      {/* subtle atmosphere */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'radial-gradient(90% 55% at 15% 0%, rgba(0,230,118,0.10) 0%, rgba(0,230,118,0) 62%)',
          pointerEvents: 'none',
        }}
      />

      {/* header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          position: 'relative',
        }}
      >
        <BrandLockup scale={scale} />
        <WeekPill text={`Week ${week} Recap`} scale={scale} />
      </div>

      {/* title */}
      <div style={{ position: 'relative' }}>
        <h1
          style={{
            fontSize: vertical ? 62 : 48,
            fontWeight: 800,
            letterSpacing: '-0.03em',
            color: '#F8FAFC',
            lineHeight: 1.02,
            margin: 0,
          }}
        >
          {index.name}
        </h1>
        {options.showHeadline ? (
          <p
            style={{
              margin: 0,
              marginTop: 18,
              fontSize: vertical ? 32 : 20,
              fontWeight: 600,
              letterSpacing: '-0.01em',
              color: '#00E676',
              lineHeight: 1.25,
              ...clamp2,
            }}
          >
            {options.headline || index.subtitle}
          </p>
        ) : (
          <p
            style={{
              margin: 0,
              marginTop: 16,
              fontSize: vertical ? 26 : 18,
              fontWeight: 500,
              color: '#8A94A6',
              lineHeight: 1.35,
              ...clamp2,
            }}
          >
            {index.subtitle}
          </p>
        )}
      </div>

      {/* hero numbers */}
      <div
        style={{
          display: 'flex',
          gap: vertical ? 48 : 64,
          position: 'relative',
          flexDirection: vertical ? 'column' : 'row',
          alignItems: vertical ? 'stretch' : 'flex-end',
        }}
      >
        <HeroStat
          label="Custom Index"
          value={heroIndex}
          points={`${fmtPts(point?.indexLevel)} pts · ${fmtDate(point?.dateISO)}`}
          color="#00E676"
          size={vertical ? 132 : 76}
          scale={scale}
        />
        {options.showBenchmark ? (
          <HeroStat
            label={benchName}
            value={heroBench}
            points={`${fmtPts(point?.benchLevel)} pts normalized`}
            color="#64748B"
            size={vertical ? 76 : 48}
            scale={scale}
          />
        ) : null}
        <div style={{ marginLeft: vertical ? 0 : 'auto' }}>
          <div
            className="font-semibold uppercase text-steel"
            style={{ fontSize: 12 * scale, letterSpacing: `${0.22 * scale}em` }}
          >
            Net Alpha vs. {benchName}
          </div>
          <div
            className="num font-bold leading-none"
            style={{ fontSize: vertical ? 88 : 56, color: alphaColor, marginTop: 12 * scale }}
          >
            {heroAlpha}
          </div>
          {point?.weeklyIndexPct !== null && point?.weeklyIndexPct !== undefined ? (
            <div
              className="num font-medium text-steel"
              style={{ fontSize: 15 * scale, marginTop: 10 * scale }}
            >
              Week {week}: {fmtPct(point.weeklyIndexPct)} ·{' '}
              {fmtBps((point.alphaPct ?? 0) * 100)} alpha
            </div>
          ) : null}
        </div>
      </div>

      {/* callouts */}
      {options.showCallouts && attr ? (
        <div style={{ display: 'flex', gap: 20 * scale, position: 'relative' }}>
          {attr.topDriver ? (
            <CalloutChip
              kind="winner"
              ticker={attr.topDriver.ticker}
              value={fmtPct(attr.topDriver.weekReturnPct)}
              bps={fmtBps(attr.topDriver.contributionBps)}
              scale={scale}
            />
          ) : (
            <CalloutChip kind="winner" ticker="—" value="0.00%" bps="0 bps" scale={scale} />
          )}
          {attr.topDrag ? (
            <CalloutChip
              kind="loser"
              ticker={attr.topDrag.ticker}
              value={fmtPct(attr.topDrag.weekReturnPct)}
              bps={fmtBps(attr.topDrag.contributionBps)}
              scale={scale}
            />
          ) : (
            <CalloutChip kind="loser" ticker="—" value="0.00%" bps="0 bps" scale={scale} />
          )}
        </div>
      ) : null}

      {/* chart */}
      <div style={{ position: 'relative', marginTop: vertical ? 24 : 0 }}>
        <StaticLineChart
          points={series.map((p) => ({
            label: p.weekNumber === 0 ? 'W0' : `W${p.weekNumber}`,
            indexLevel: p.indexLevel,
            benchLevel: p.benchLevel,
          }))}
          width={chartW}
          height={chartH}
          showBenchmark={options.showBenchmark}
          indexStroke={vertical ? 6 : 5}
          benchStroke={vertical ? 4 : 3}
        />
      </div>

      {/* disclaimer */}
      <div
        style={{
          position: 'relative',
          borderTop: '1px solid #242A38',
          paddingTop: vertical ? 28 : 18,
          display: 'flex',
          flexDirection: vertical ? 'column' : 'row',
          alignItems: vertical ? 'flex-start' : 'center',
          justifyContent: 'space-between',
          gap: vertical ? 12 : 24,
        }}
      >
        <span
          className="font-semibold uppercase text-steel"
          style={{
            fontSize: 12 * scale,
            letterSpacing: `${0.2 * scale}em`,
            whiteSpace: 'nowrap',
          }}
        >
          {DISCLAIMER}
        </span>
        <span
          className="num font-medium text-steel"
          style={{
            fontSize: 12 * scale,
            letterSpacing: `${0.12 * scale}em`,
            whiteSpace: 'nowrap',
          }}
        >
          {fmtDate(point?.dateISO)} · {benchName}
        </span>
      </div>
    </div>
  );
}