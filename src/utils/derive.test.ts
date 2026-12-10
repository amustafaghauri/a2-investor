import { describe, expect, it } from 'vitest';
import { buildDemoIndex } from '../data/demoData';
import {
  buildAttribution,
  buildConstituentRows,
  buildLeaderboard,
  buildSeries,
  buildSummary,
  computeLevels,
  previewWeeklyClose,
  weightInfo,
} from './derive';

/**
 * The derived selectors are the layer between the pure math engine and the UI.
 * These pin the demo dataset end to end, including the exact lookup that maps
 * "top weekly driver" onto the sorted display list.
 */
const demo = buildDemoIndex();

describe('weights (frozen at lock)', () => {
  it('freezes W₀ on the demo basket exactly as specified', () => {
    const info = weightInfo(demo);
    expect(info.frozen).toBe(true);
    expect(info.weights.map((w) => +(w * 100).toFixed(2))).toEqual([
      24.4, 23.34, 18.83, 19.89, 13.53,
    ]);
    expect(info.weights.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12);
  });
});

describe('series', () => {
  it('anchors week 0 at exactly 1,000.00 for both lines', () => {
    const series = buildSeries(demo);
    expect(series).toHaveLength(5);
    expect(series[0].indexLevel).toBe(1000);
    expect(series[0].benchLevel).toBe(1000);
    expect(series[0].weeklyIndexPct).toBeNull();
  });

  it('reproduces the week 4 close', () => {
    const last = buildSeries(demo).at(-1)!;
    expect(last.weekNumber).toBe(4);
    expect(last.indexLevel).toBeCloseTo(1052.27, 1);
    expect(last.benchLevel).toBeCloseTo(1034.32, 1);
    expect(last.indexCumPct).toBeCloseTo(5.23, 1);
    expect(last.benchCumPct).toBeCloseTo(3.43, 1);
    expect(last.alphaPct).toBeCloseTo(1.79, 1);
    expect(last.weeklyIndexPct).toBeCloseTo(1.31, 1);
  });
});

describe('weekly attribution', () => {
  it('names MARI the top driver and FFL the biggest drag in week 4', () => {
    const attr = buildAttribution(demo, 4)!;
    expect(attr.topDriver?.ticker).toBe('MARI');
    expect(attr.topDrag?.ticker).toBe('FFL');
    // the display list is sorted, but the driver must still be the right name
    expect(attr.entries[0].ticker).toBe('MARI');
    expect(attr.topDriver?.contributionBps).toBeCloseTo(93.4, 0);
    expect(attr.topDrag?.contributionBps).toBeCloseTo(-28.9, 0);
  });

  it('names FFC the top driver and MARI the drag in week 3', () => {
    const attr = buildAttribution(demo, 3)!;
    expect(attr.topDriver?.ticker).toBe('FFC'); // the PKR 8.00 dividend lands here
    expect(attr.topDriver?.weekReturnPct).toBeCloseTo(3.65, 1);
    expect(attr.topDrag?.ticker).toBe('MARI');
  });

  it('reconciles contributions against the index weekly change', () => {
    const attr = buildAttribution(demo, 4)!;
    expect(attr.indexWeeklyPct).toBeCloseTo(1.31, 1);
    expect(attr.contributionTotalPct).toBeCloseTo(1.32, 1);
    expect(attr.cashEffectBps).toBeCloseTo(1.2, 0);
    // …and ties out exactly in a week with no carried dividend cash
    const attr3 = buildAttribution(demo, 3)!;
    expect(attr3.cashEffectBps).toBeCloseTo(0, 6);
  });

  it('returns null for a week that does not exist', () => {
    expect(buildAttribution(demo, 5)).toBeNull();
    expect(buildAttribution(demo, 0)).toBeNull();
  });
});

describe('summary, rows and leaderboard', () => {
  it('summarises the demo KPIs', () => {
    const s = buildSummary(demo);
    expect(s.hasData).toBe(true);
    expect(s.indexLevel).toBeCloseTo(1052.27, 1);
    expect(s.alphaPct).toBeCloseTo(1.79, 1);
    expect(s.latestWeek).toBe(4);
    expect(s.topMover?.ticker).toBe('MARI');
    expect(s.topMoverBps).toBeCloseTo(93.4, 0);
  });

  it('attributes index contribution as W₀ × R per constituent', () => {
    const rows = buildConstituentRows(demo);
    expect(rows).toHaveLength(5);
    const ffc = rows.find((r) => r.ticker === 'FFC')!;
    expect(ffc.totalReturnPct).toBeCloseTo(9.75, 1); // includes the PKR 8.00 dividend
    expect(ffc.cumDiv).toBe(8);
    expect(ffc.contributionPct).toBeCloseTo(2.38, 1); // 24.40% × 9.75%
    // contributions sum to the index total return
    const total = rows.reduce((a, r) => a + r.contributionPct, 0);
    expect(total).toBeCloseTo(5.23, 1);
  });

  it('ranks saved indexes by net alpha', () => {
    const rows = buildLeaderboard({
      version: 1,
      activeIndexId: demo.id,
      indexes: [demo],
    });
    expect(rows).toHaveLength(1);
    expect(rows[0].alphaPct).toBeCloseTo(1.79, 1);
    expect(rows[0].indexCumPct).toBeCloseTo(5.23, 1);
  });

  it('previews a new weekly close before it is saved', () => {
    const draft = {
      weekNumber: 5,
      weekEnding: '2026-12-11',
      benchmarkClose: 119_000,
      prices: Object.fromEntries(
        demo.constituents.map((c) => {
          const prev = demo.snapshots.at(-1)!.prices[c.id];
          return [c.id, { ...prev, close: prev.close * 1.01 }];
        }),
      ),
    };
    const preview = previewWeeklyClose(demo, draft);
    expect(preview.ready).toBe(true);
    const levels = computeLevels(demo, [...demo.snapshots, draft]);
    expect(preview.indexLevel).toBeCloseTo(levels.at(-1)!.level, 10);
    expect(preview.weeklyPct).toBeCloseTo(1.0, 1);

    // an incomplete draft is flagged, not silently mis-priced
    const incomplete = previewWeeklyClose(demo, {
      ...draft,
      prices: { ...draft.prices, ffc: { close: 0, cumDiv: 0, adjFactor: 1 } },
    });
    expect(incomplete.ready).toBe(false);
    expect(incomplete.note).toContain('FFC');
  });
});