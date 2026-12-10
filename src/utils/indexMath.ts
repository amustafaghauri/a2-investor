/**
 * ─────────────────────────────────────────────────────────────────────────────
 * THE A2 INVESTOR — exact mathematical & data engine
 * ─────────────────────────────────────────────────────────────────────────────
 * Pure, side-effect-free TypeScript. Every formula used anywhere in the app
 * lives here so it can be unit-tested to precision (see indexMath.test.ts).
 *
 * Notation
 *   S_i        rubric total score of constituent i (0–100)
 *   W_i,0      frozen launch weight of constituent i (Σ W = 1.000000)
 *   P_i,0      launch price (PKR)
 *   P_i,t      closing price at week t
 *   Adj_i,t    bonus / split adjustment factor at week t
 *   D_i,t      cumulative cash dividends per share since launch, through week t
 *   B_0, B_t   benchmark level at launch / at week t
 * ─────────────────────────────────────────────────────────────────────────────
 */

import { RUBRIC_MAX, RUBRIC_ORDER, type RubricScores } from '../types';

/** Index base value at launch (t = 0). */
export const INDEX_BASE = 1000;
/** Default single-stock concentration cap when n < 10. */
export const DEFAULT_CAP_LT10 = 25;
/** Default single-stock concentration cap when n >= 10. */
export const DEFAULT_CAP_GTE10 = 15;
/** Tolerance used when checking weight sums and cap violations. */
export const EPS = 1e-12;

/* ────────────────────────────── 1. Scoring rubric ────────────────────────── */

/** Clamps a rubric entry into its allowed [0, max] range. */
export function clampScore(value: number, max: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(max, Math.max(0, value));
}

/** Coerces any partial / dirty score bag into a valid 5-field rubric. */
export function normalizeScores(raw: Partial<RubricScores> | undefined): RubricScores {
  const out = {} as RubricScores;
  for (const key of RUBRIC_ORDER) {
    const value = Number(raw?.[key]);
    out[key] = clampScore(value, RUBRIC_MAX[key]);
  }
  return out;
}

/** eps + roe + div — the 70-point fundamental leg. */
export function fundamentalScore(s: RubricScores): number {
  return s.eps + s.roe + s.div;
}

/** theme1 + theme2 — the 30-point thematic leg. */
export function thematicScore(s: RubricScores): number {
  return s.theme1 + s.theme2;
}

/** S_i — total rubric score, 0–100. */
export function totalScore(s: RubricScores): number {
  return fundamentalScore(s) + thematicScore(s);
}

/* ───────────────────── 2. Weights + concentration cap ────────────────────── */

export type CapResult = {
  /** W_i,0 values summing to exactly 1 (within EPS). */
  weights: number[];
  /** Which entries were clamped to the cap. */
  capped: boolean[];
  /** Iterations of the clamp-and-redistribute loop that were required. */
  iterations: number;
  /** False when capPct < 1/n — the cap is mathematically infeasible. */
  feasible: boolean;
  /** The cap actually applied (raised to 1/n when the request was infeasible). */
  effectiveCapPct: number;
};

/**
 * Raw weight:  W_i,raw = S_i / Σ_j S_j
 *
 * Degenerate case: if every score is zero the basket would divide by zero, so
 * the constituents are weighted equally instead. This can only happen on an
 * unscored draft, and the UI surfaces the condition.
 */
export function computeRawWeights(scores: number[]): number[] {
  const n = scores.length;
  if (n === 0) return [];
  const sum = scores.reduce((acc, s) => acc + (Number.isFinite(s) ? s : 0), 0);
  if (sum <= 0) return scores.map(() => 1 / n);
  return scores.map((s) => (Number.isFinite(s) ? s : 0) / sum);
}

/**
 * Iterative single-stock concentration cap with proportional redistribution.
 *
 * Repeatedly: clamp every constituent above `capPct` down to `capPct`, collect
 * the excess and redistribute it across the remaining *uncapped* constituents
 * in proportion to their relative scores, until nobody exceeds the cap.
 *
 * Because raw weights are exactly proportional to scores, "proportional to
 * relative scores" and "proportional to relative raw weight" coincide for the
 * uncapped set; the score form is used here as specified.
 *
 * The loop converges to the water-filling solution  W_i = min(cap, k · S_i),
 * and is guaranteed to terminate: every iteration either finishes or moves at
 * least one constituent permanently onto the cap. A 100-iteration guard is kept
 * purely as a belt-and-braces bound.
 *
 * Returns weights with Σ W = 1.000000 (residual is absorbed by the largest
 * weight at the 1e-12 level so displayed percentages always total 100.00).
 */
export function applyConcentrationCap(
  raw: number[],
  scores: number[],
  capPct: number,
): CapResult {
  const n = raw.length;
  if (n === 0) {
    return { weights: [], capped: [], iterations: 0, feasible: true, effectiveCapPct: capPct };
  }

  // A single-stock cap below 1/n cannot sum to 1: raise it to 1/n and report
  // the request as infeasible so the UI can warn the operator.
  const minPct = (100 / n) * (1 - 1e-9);
  const feasible = !(capPct < minPct);
  const effectiveCapPct = feasible ? capPct : 100 / n;
  const cap = effectiveCapPct / 100;

  const weights = raw.slice();
  const capped = new Array<boolean>(n).fill(false);
  let iterations = 0;

  for (let iter = 0; iter < 100; iter += 1) {
    iterations = iter + 1;

    const over: number[] = [];
    for (let i = 0; i < n; i += 1) {
      if (!capped[i] && weights[i] > cap + EPS) over.push(i);
    }
    if (over.length === 0) break;

    let excess = 0;
    for (const i of over) {
      excess += weights[i] - cap;
      weights[i] = cap;
      capped[i] = true;
    }

    const pool: number[] = [];
    for (let i = 0; i < n; i += 1) {
      if (!capped[i]) pool.push(i);
    }
    if (pool.length === 0) break; // every constituent sits exactly on the cap

    let poolScoreSum = 0;
    for (const j of pool) poolScoreSum += scores[j] > 0 ? scores[j] : 0;

    if (poolScoreSum > 0) {
      for (const j of pool) {
        weights[j] += excess * (scores[j] > 0 ? scores[j] : 0) / poolScoreSum;
      }
    } else {
      // No score signal left in the pool — spread the excess evenly.
      for (const j of pool) weights[j] += excess / pool.length;
    }
  }

  // Final normalisation so Σ W = 1 exactly (no visible drift in the totals).
  const total = weights.reduce((a, b) => a + b, 0);
  const drift = 1 - total;
  if (Math.abs(drift) > 0) {
    let biggest = 0;
    for (let i = 1; i < n; i += 1) if (weights[i] > weights[biggest]) biggest = i;
    weights[biggest] += drift;
  }

  return { weights, capped, iterations, feasible, effectiveCapPct };
}

/** One-call weight engine: raw weights, then the optional concentration cap. */
export function computeWeights(
  scores: number[],
  capEnabled: boolean,
  capPct: number,
): CapResult {
  const raw = computeRawWeights(scores);
  if (!capEnabled) {
    return {
      weights: raw,
      capped: raw.map(() => false),
      iterations: 0,
      feasible: true,
      effectiveCapPct: capPct,
    };
  }
  return applyConcentrationCap(raw, scores, capPct);
}

/** Default cap for a basket of n constituents: 25% under 10 names, else 15%. */
export function defaultCapFor(n: number): number {
  return n < 10 ? DEFAULT_CAP_LT10 : DEFAULT_CAP_GTE10;
}

/* ──────────────────── 3. Weekly close total-return engine ────────────────── */

/**
 * Constituent cumulative total return at week t:
 *
 *   R_i,t = ( (P_i,t × Adj_i,t) + D_i,t ) / P_i,0  −  1
 */
export function cumulativeTotalReturn(
  launchPrice: number,
  close: number,
  adjFactor: number,
  cumDiv: number,
): number {
  if (!Number.isFinite(launchPrice) || launchPrice <= 0) return 0;
  return (close * adjFactor + cumDiv) / launchPrice - 1;
}

/**
 * Custom index level at week t:
 *
 *   Index_t = 1000 × Σ_i ( W_i,0 × (1 + R_i,t) )
 */
export function indexLevel(weights: number[], cumulativeReturns: number[]): number {
  let sum = 0;
  for (let i = 0; i < weights.length; i += 1) {
    sum += weights[i] * (1 + (cumulativeReturns[i] ?? 0));
  }
  return INDEX_BASE * sum;
}

/** Normalized benchmark level at week t:  NormBench_t = 1000 × (B_t / B_0). */
export function normalizedBenchmark(benchmarkLaunch: number, benchmarkClose: number): number {
  if (!Number.isFinite(benchmarkLaunch) || benchmarkLaunch <= 0) return INDEX_BASE;
  return INDEX_BASE * (benchmarkClose / benchmarkLaunch);
}

/**
 * Cumulative net alpha (outperformance) as a decimal fraction:
 *
 *   Alpha_t = (Index_t − 1000)/1000 − (NormBench_t − 1000)/1000
 */
export function cumulativeAlpha(level: number, benchmarkLevel: number): number {
  return (level - INDEX_BASE) / INDEX_BASE - (benchmarkLevel - INDEX_BASE) / INDEX_BASE;
}

/** ΔD_i,t — dividends per share that actually landed inside week t. */
export function dividendDelta(prevCumDiv: number | undefined, cumDiv: number): number {
  return cumDiv - (prevCumDiv ?? 0);
}

/**
 * Single-week constituent return:
 *
 *   r_i,t = ( (P_i,t × Adj_i,t) + ΔD_i,t ) / (P_i,t−1 × Adj_i,t−1)  −  1
 */
export function weeklyReturn(
  prevClose: number,
  prevAdjFactor: number,
  close: number,
  adjFactor: number,
  deltaDiv: number,
): number {
  const denom = prevClose * prevAdjFactor;
  if (!Number.isFinite(denom) || denom <= 0) return 0;
  return (close * adjFactor + deltaDiv) / denom - 1;
}

/**
 * Start-of-week effective dollar value and weight:
 *
 *   V_i,t−1 = W_i,0 × (1 + R_i,t−1)
 *   w_i,t−1 = V_i,t−1 / _j V_j,t−1
 */
export function startOfWeekWeights(
  weights0: number[],
  cumulativeReturnsPrev: number[],
): number[] {
  const values = weights0.map((w, i) => w * (1 + (cumulativeReturnsPrev[i] ?? 0)));
  const total = values.reduce((a, b) => a + b, 0);
  if (total <= 0) return weights0.map(() => 0);
  return values.map((v) => v / total);
}

export type AttributionRow = {
  index: number;
  /** w_i,t−1 — start-of-week effective weight (decimal fraction). */
  startWeight: number;
  /** r_i,t — single-week return (decimal fraction). */
  weekReturn: number;
  /** w_i,t−1 × r_i,t — contribution to the weekly index move (decimal fraction). */
  contribution: number;
  /** Same contribution expressed in basis points of index return. */
  contributionBps: number;
};

/**
 * Single-week constituent attribution:
 *
 *   Contrib_i,t = w_i,t−1 × r_i,t
 *
 * Σ_i Contrib_i,t equals the index's own single-week return exactly, which the
 * unit tests pin.
 */
export function weeklyAttribution(
  weights0: number[],
  cumulativeReturnsPrev: number[],
  weekReturns: number[],
): AttributionRow[] {
  const w = startOfWeekWeights(weights0, cumulativeReturnsPrev);
  return weekReturns.map((r, i) => {
    const contribution = (w[i] ?? 0) * r;
    return {
      index: i,
      startWeight: w[i] ?? 0,
      weekReturn: r,
      contribution,
      contributionBps: contribution * 10000,
    };
  });
}

/** Index of the largest positive contribution, or -1 when none is positive. */
export function topDriverIndex(rows: AttributionRow[]): number {
  let best = -1;
  for (const row of rows) {
    if (row.contribution <= 0) continue;
    if (best === -1 || row.contribution > rows[best].contribution) best = row.index;
  }
  return best;
}

/** Index of the largest negative contribution, or -1 when none is negative. */
export function topDragIndex(rows: AttributionRow[]): number {
  let worst = -1;
  for (const row of rows) {
    if (row.contribution >= 0) continue;
    if (worst === -1 || row.contribution < rows[worst].contribution) worst = row.index;
  }
  return worst;
}