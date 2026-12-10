import { describe, expect, it } from 'vitest';
import { RUBRIC_MAX, type RubricScores } from '../types';
import {
  INDEX_BASE,
  applyConcentrationCap,
  computeRawWeights,
  computeWeights,
  cumulativeAlpha,
  cumulativeTotalReturn,
  defaultCapFor,
  dividendDelta,
  fundamentalScore,
  indexLevel,
  normalizedBenchmark,
  normalizeScores,
  startOfWeekWeights,
  thematicScore,
  topDragIndex,
  topDriverIndex,
  totalScore,
  weeklyAttribution,
  weeklyReturn,
} from './indexMath';

/* ─────────────────────────── demo basket fixture ─────────────────────────── */
// "The Fauji Index (Pilot v1.0)" — the pre-loaded demo, used as the reference
// dataset so the demo the operator sees is exactly what these tests pin.

const SCORES = [92, 88, 75, 71, 51]; // FFC, MARI, AKBL, FCCL, FFL
const TICKERS = ['FFC', 'MARI', 'AKBL', 'FCCL', 'FFL'];
const LAUNCH = [365, 540, 41.2, 38.5, 15.8];
const WEEK4 = [392.6, 571.2, 43.15, 39.2, 16.05];
const WEEK3 = [384, 548.75, 42.3, 39.8, 16.4];
// FFC pays a PKR 8.00 cash dividend inside week 3 (cumulative from week 3 on).
const CUM_DIV_W3 = [8, 0, 0, 0, 0];
const CUM_DIV_W4 = [8, 0, 0, 0, 0];

const B0 = 114_500;
const B4 = 118_430;

const weights0 = computeRawWeights(SCORES); // n = 5 < 10 → 25% cap never binds

/* ────────────────────────────── scoring rubric ───────────────────────────── */

describe('70/30 hybrid scoring rubric', () => {
  it('sums the five categories to totalScore', () => {
    const s: RubricScores = { eps: 22, roe: 23, div: 18, theme1: 15, theme2: 14 };
    expect(fundamentalScore(s)).toBe(63);
    expect(thematicScore(s)).toBe(29);
    expect(totalScore(s)).toBe(92);
  });

  it('pins the demo constituent scores', () => {
    expect(totalScore({ eps: 22, roe: 23, div: 18, theme1: 15, theme2: 14 })).toBe(92); // FFC
    expect(totalScore({ eps: 24, roe: 24, div: 14, theme1: 15, theme2: 11 })).toBe(88); // MARI
    expect(totalScore({ eps: 19, roe: 17, div: 10, theme1: 12, theme2: 13 })).toBe(71); // FCCL
    expect(totalScore({ eps: 18, roe: 19, div: 14, theme1: 11, theme2: 13 })).toBe(75); // AKBL
    expect(totalScore({ eps: 16, roe: 11, div: 0, theme1: 10, theme2: 14 })).toBe(51); // FFL
  });

  it('clamps out-of-range and non-numeric input', () => {
    expect(normalizeScores({ eps: 999, roe: -5, div: Number.NaN })).toEqual({
      eps: RUBRIC_MAX.eps,
      roe: 0,
      div: 0,
      theme1: 0,
      theme2: 0,
    });
    expect(totalScore(normalizeScores(undefined))).toBe(0);
  });
});

/* ───────────────────────── raw weights + concentration cap ───────────────── */

describe('raw weight allocation', () => {
  it('computes W_i,raw = S_i / ΣS_j for the demo basket', () => {
    // 92 + 88 + 75 + 71 + 51 = 377
    expect(weights0[0]).toBeCloseTo(92 / 377, 12); // FFC  24.4032%
    expect(weights0[1]).toBeCloseTo(88 / 377, 12); // MARI 23.3422%
    expect(weights0[2]).toBeCloseTo(75 / 377, 12); // AKBL 19.8939%
    expect(weights0[3]).toBeCloseTo(71 / 377, 12); // FCCL 18.8329%
    expect(weights0[4]).toBeCloseTo(51 / 377, 12); // FFL  13.5279%
  });

  it('always sums to exactly 1', () => {
    expect(weights0.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12);
  });

  it('falls back to equal weights when every score is zero', () => {
    expect(computeRawWeights([0, 0, 0])).toEqual([1 / 3, 1 / 3, 1 / 3]);
    expect(computeRawWeights([])).toEqual([]);
  });

  it('uses the spec defaults: 25% under 10 names, 15% at 10+', () => {
    expect(defaultCapFor(5)).toBe(25);
    expect(defaultCapFor(9)).toBe(25);
    expect(defaultCapFor(10)).toBe(15);
  });
});

describe('iterative concentration cap & redistribution', () => {
  it('leaves an already-compliant basket untouched', () => {
    const res = applyConcentrationCap(weights0, SCORES, 25);
    expect(res.iterations).toBe(1);
    expect(res.capped.some(Boolean)).toBe(false);
    res.weights.forEach((w, i) => expect(w).toBeCloseTo(weights0[i], 12));
  });

  it('clamps to a 22% cap and redistributes by relative score', () => {
    const res = applyConcentrationCap(weights0, SCORES, 22);
    expect(res.capped[0]).toBe(true); // FFC  24.40% → 22.00%
    expect(res.capped[1]).toBe(true); // MARI 23.34% → 22.00%
    expect(res.weights[0]).toBeCloseTo(0.22, 12);
    expect(res.weights[1]).toBeCloseTo(0.22, 12);
    // The whole excess (0.56 of the basket) lands on AKBL : FCCL : FFL in
    // proportion to their scores 75 : 71 : 51.
    const poolShare = (1 - 0.44);
    expect(res.weights[2]).toBeCloseTo((poolShare * 75) / 197, 12);
    expect(res.weights[3]).toBeCloseTo((poolShare * 71) / 197, 12);
    expect(res.weights[4]).toBeCloseTo((poolShare * 51) / 197, 12);
    expect(res.weights.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12);
  });

  it('converges to equal weights when cap = 1/n', () => {
    const res = applyConcentrationCap(weights0, SCORES, 20); // 20% = 1/5
    res.weights.forEach((w) => expect(w).toBeCloseTo(0.2, 10));
    expect(res.weights.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12);
  });

  it('never lets any constituent exceed the cap after redistribution', () => {
    for (const cap of [12, 15, 18, 21, 22.5, 30]) {
      const res = applyConcentrationCap(weights0, SCORES, cap);
      const eff = res.effectiveCapPct / 100;
      res.weights.forEach((w) => expect(w).toBeLessThanOrEqual(eff + 1e-12));
      expect(res.weights.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12);
    }
  });

  it('flags an infeasible cap (< 1/n) and raises it to 1/n', () => {
    const res = applyConcentrationCap(weights0, SCORES, 10); // 10% < 20% = 1/5
    expect(res.feasible).toBe(false);
    expect(res.effectiveCapPct).toBeCloseTo(20, 10);
    res.weights.forEach((w) => expect(w).toBeCloseTo(0.2, 10));
  });

  it('handles a disabled cap and a 1-name basket', () => {
    const off = computeWeights(SCORES, false, 25);
    expect(off.iterations).toBe(0);
    expect(off.weights).toEqual(weights0);

    const single = computeWeights([50], true, 10);
    expect(single.feasible).toBe(false); // cap must be 100% for one name
    expect(single.weights[0]).toBeCloseTo(1, 12);
  });
});

/* ─────────────────────────── total return engine ────────────────────────── */

describe('weekly close total return engine', () => {
  it('computes R_i,t = ((P_t × Adj) + D_t)/P0 − 1', () => {
    // FFC at week 4 with the PKR 8.00 cumulative dividend
    expect(cumulativeTotalReturn(365, 392.6, 1, 8)).toBeCloseTo(400.6 / 365 - 1, 12);
    // MARI at week 4, no dividend
    expect(cumulativeTotalReturn(540, 571.2, 1, 0)).toBeCloseTo(571.2 / 540 - 1, 12);
  });

  it('applies the bonus/split adjustment factor', () => {
    // 1:1 bonus halves the quoted price but not the investor's return
    expect(cumulativeTotalReturn(100, 50, 2, 0)).toBeCloseTo(0, 12);
    // ...and a dividend on top is still a real return
    expect(cumulativeTotalReturn(100, 50, 2, 4)).toBeCloseTo(0.04, 12);
  });

  it('guards against a zero / invalid launch price', () => {
    expect(cumulativeTotalReturn(0, 10, 1, 0)).toBe(0);
    expect(cumulativeTotalReturn(Number.NaN, 10, 1, 0)).toBe(0);
  });

  it('only books the PKR 8.00 FFC dividend in the week it is paid', () => {
    expect(dividendDelta(0, 8)).toBe(8); // week 3 lands the full dividend
    expect(dividendDelta(8, 8)).toBe(0); // week 4 adds nothing further
    expect(dividendDelta(undefined, 8)).toBe(8);

    // week 3 return includes the dividend …
    expect(weeklyReturn(378.2, 1, 384, 1, 8)).toBeCloseTo(392 / 378.2 - 1, 12);
    // … the week 4 return does not
    expect(weeklyReturn(384, 1, 392.6, 1, 0)).toBeCloseTo(392.6 / 384 - 1, 12);
  });

  it('anchors Index_t = 1000 × Σ W_i,0 (1 + R_i,t) at 1,000.00 on launch day', () => {
    expect(indexLevel(weights0, [0, 0, 0, 0, 0])).toBeCloseTo(INDEX_BASE, 10);
    expect(INDEX_BASE).toBe(1000);
  });

  it('reproduces the demo Week 4 close', () => {
    const r = WEEK4.map((p, i) =>
      cumulativeTotalReturn(LAUNCH[i], p, 1, CUM_DIV_W4[i]),
    );
    const level = indexLevel(weights0, r);
    expect(level).toBeCloseTo(1052.27, 1); // 1,052.27 pts  → +5.23%

    const bench = normalizedBenchmark(B0, B4);
    expect(bench).toBeCloseTo(1034.32, 1); // 1,034.32 pts  → +3.43%

    const alpha = cumulativeAlpha(level, bench);
    expect(alpha).toBeCloseTo(0.017946, 5); // +1.79% net alpha
  });

  it('normalizes the benchmark to 1,000.00 at launch', () => {
    expect(normalizedBenchmark(114_500, 114_500)).toBeCloseTo(1000, 12);
    expect(normalizedBenchmark(0, 100)).toBe(1000); // guarded
    expect(cumulativeAlpha(1000, 1000)).toBe(0);
  });
});

/* ──────────────────────── single-week attribution ──────────────────────── */

describe('single-week constituent attribution', () => {
  // Week 4 attribution: start-of-week weights come from the week 3 state.
  const rPrev = WEEK3.map((p, i) => cumulativeTotalReturn(LAUNCH[i], p, 1, CUM_DIV_W3[i]));
  const weekReturns = WEEK4.map((p, i) =>
    weeklyReturn(WEEK3[i], 1, p, 1, dividendDelta(CUM_DIV_W3[i], CUM_DIV_W4[i])),
  );
  const rows = weeklyAttribution(weights0, rPrev, weekReturns);

  it('derives start-of-week weights from V_i,t−1 = W_i,0 (1 + R_i,t−1)', () => {
    const w = startOfWeekWeights(weights0, rPrev);
    expect(w.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12);
    // FFC carries the largest effective weight after 3 strong weeks
    expect(w[0]).toBeCloseTo(0.252333, 5);
    expect(w[1]).toBeCloseTo(0.228378, 5);
    expect(w[2]).toBeCloseTo(0.196651, 5);
    expect(w[3]).toBeCloseTo(0.187442, 5);
    expect(w[4]).toBeCloseTo(0.135194, 5);
  });

  it('books Contrib_i,t = w_i,t−1 × r_i,t in basis points', () => {
    expect(rows[1].weekReturn).toBeCloseTo(571.2 / 548.75 - 1, 12); // MARI +4.09%
    expect(rows[1].contributionBps).toBeCloseTo(93.4, 0); // +93 bps
    expect(rows[4].weekReturn).toBeCloseTo(16.05 / 16.4 - 1, 12); // FFL −2.13%
    expect(rows[4].contributionBps).toBeCloseTo(-28.9, 0); // −29 bps
  });

  it('names MARI the top weekly driver and FFL the biggest weekly drag', () => {
    expect(TICKERS[topDriverIndex(rows)]).toBe('MARI');
    expect(TICKERS[topDragIndex(rows)]).toBe('FFL');
  });

  it('contributions sum exactly to the index weekly return when no dividend cash is carried', () => {
    // Week 2 → Week 3: every D_{t−1} is still 0, so the spec's per-week r chains
    // exactly onto the cumulative R and the attribution must tie out perfectly.
    const week2 = [378.2, 561.5, 41.4, 39.05, 15.95];
    const rPrev2 = week2.map((p, i) => cumulativeTotalReturn(LAUNCH[i], p, 1, 0));
    const rows3 = weeklyAttribution(
      weights0,
      rPrev2,
      WEEK3.map((p, i) => weeklyReturn(week2[i], 1, p, 1, dividendDelta(0, CUM_DIV_W3[i]))),
    );
    const contributed3 = rows3.reduce((a, r) => a + r.contribution, 0);
    const levelPrev3 = indexLevel(weights0, rPrev2);
    const level3 = indexLevel(
      weights0,
      WEEK3.map((p, i) => cumulativeTotalReturn(LAUNCH[i], p, 1, CUM_DIV_W3[i])),
    );
    expect(contributed3).toBeCloseTo(level3 / levelPrev3 - 1, 12);
  });

  it('ties out modulo the non-reinvested dividend-cash effect', () => {
    // From week 4 on, FFC's PKR 8.00 dividend sits in the basket as cash: it is
    // included in R (terminal value) but never grows at r_i,t. The residual is
    // exactly that effect, so the operator can reconcile the numbers to the bp.
    const contributed = rows.reduce((a, r) => a + r.contribution, 0);
    const levelPrev = indexLevel(weights0, rPrev);
    const levelNow = indexLevel(
      weights0,
      WEEK4.map((p, i) => cumulativeTotalReturn(LAUNCH[i], p, 1, CUM_DIV_W4[i])),
    );
    const actual = levelNow / levelPrev - 1;
    expect(contributed).toBeCloseTo(actual, 3);

    const wPrev = startOfWeekWeights(weights0, rPrev);
    const chained = WEEK4.map(
      (p, i) => (p + CUM_DIV_W4[i]) / (WEEK3[i] + CUM_DIV_W3[i]) - 1,
    );
    const chainGap = rows.reduce((a, r, i) => a + wPrev[i] * (r.weekReturn - chained[i]), 0);
    expect(contributed - actual).toBeCloseTo(chainGap, 12);
  });

  it('reports no driver and no drag for a flat week', () => {
    const flat = weeklyAttribution(weights0, rPrev, [0, 0, 0, 0, 0]);
    expect(topDriverIndex(flat)).toBe(-1);
    expect(topDragIndex(flat)).toBe(-1);
  });
});