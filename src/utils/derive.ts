/**
 * Derived selectors — every chart, table and KPI in the app is computed here
 * from the raw `IndexRecord` (constituents + weekly snapshots). Nothing derived
 * is ever stored, so editing or deleting a past week recalculates the entire
 * studio automatically.
 */

import {
  BENCHMARKS,
  type Constituent,
  type IndexRecord,
  type PriceEntry,
  type StudioState,
  type WeeklySnapshot,
} from '../types';
import * as M from './indexMath';
import { fmtDate } from './format';

/* ─────────────────────────────── helpers ──────────────────────────────── */

export function priceOf(snapshot: WeeklySnapshot | undefined, id: string): PriceEntry {
  return snapshot?.prices[id] ?? { close: 0, cumDiv: 0, adjFactor: 1 };
}

/** The price a name started week `t` at: the previous snapshot, else launch. */
export function openingPrice(
  index: IndexRecord,
  constituent: Constituent,
  week: number,
): PriceEntry {
  const prev = index.snapshots[week - 2];
  return prev
    ? priceOf(prev, constituent.id)
    : { close: constituent.launchPrice, cumDiv: 0, adjFactor: 1 };
}

export function benchmarkShort(index: IndexRecord): string {
  return BENCHMARKS[index.benchmark].short;
}

export function benchmarkLabel(index: IndexRecord): string {
  return BENCHMARKS[index.benchmark].label;
}

/* ──────────────────────────────── weights ─────────────────────────────── */

export type WeightInfo = {
  /** W_i,0 aligned to `index.constituents`. */
  weights: number[];
  byId: Record<string, number>;
  /** True once the basket is frozen at Lock & Launch. */
  frozen: boolean;
  /** Live raw/capped weights, even when frozen (for the builder's comparison). */
  liveWeights: number[];
  /** Raw score-proportional weights, before any cap. */
  rawWeights: number[];
  capped: boolean[];
  capResult: M.CapResult;
};

export function weightInfo(index: IndexRecord): WeightInfo {
  const scores = index.constituents.map((c) => M.totalScore(c.scores));
  const capResult = M.computeWeights(scores, index.capEnabled, index.capPct);
  const rawWeights = M.computeRawWeights(scores);
  const frozen =
    index.status === 'LOCKED' &&
    index.constituents.length > 0 &&
    index.constituents.every((c) => typeof c.frozenWeight === 'number');

  const weights = frozen
    ? index.constituents.map((c) => (c.frozenWeight as number))
    : capResult.weights;

  const byId: Record<string, number> = {};
  index.constituents.forEach((c, i) => {
    byId[c.id] = weights[i] ?? 0;
  });

  return {
    weights,
    byId,
    frozen,
    liveWeights: capResult.weights,
    rawWeights,
    capped: capResult.capped,
    capResult,
  };
}

/** W_i,0 in effect right now (frozen when locked, live otherwise). */
export function activeWeights(index: IndexRecord): number[] {
  return weightInfo(index).weights;
}

/* ─────────────────────────────── levels ───────────────────────────────── */

export type LevelPoint = {
  weekNumber: number;
  level: number;
  bench: number;
  weeklyLevelPct: number | null;
  weeklyBenchPct: number | null;
};

/**
 * Index and normalized benchmark level for every logged week.
 * Element `t` is week `t + 1`; week 0 (launch) is always exactly 1,000.00.
 */
export function computeLevels(
  index: IndexRecord,
  snapshots: WeeklySnapshot[] = index.snapshots,
): LevelPoint[] {
  const w = activeWeights(index);
  const out: LevelPoint[] = [];
  let prevLevel = M.INDEX_BASE;
  let prevBench = M.INDEX_BASE;

  snapshots.forEach((snap, t) => {
    const returns = index.constituents.map((c) => {
      const p = priceOf(snap, c.id);
      return M.cumulativeTotalReturn(c.launchPrice, p.close, p.adjFactor, p.cumDiv);
    });
    const level = M.indexLevel(w, returns);
    const bench = M.normalizedBenchmark(index.benchmarkLaunch, snap.benchmarkClose);

    out.push({
      weekNumber: t + 1,
      level,
      bench,
      weeklyLevelPct: prevLevel > 0 ? (level / prevLevel - 1) * 100 : null,
      weeklyBenchPct: prevBench > 0 ? (bench / prevBench - 1) * 100 : null,
    });

    prevLevel = level;
    prevBench = bench;
  });

  return out;
}

/* ──────────────────────────────── series ──────────────────────────────── */

export type SeriesPoint = {
  key: string;
  weekNumber: number;
  label: string;
  dateISO: string;
  dateLabel: string;
  indexLevel: number;
  benchLevel: number;
  indexCumPct: number;
  benchCumPct: number;
  alphaPct: number;
  weeklyIndexPct: number | null;
  weeklyBenchPct: number | null;
};

/** Chart series including the synthetic "Week 0 — Launch" anchor at 1,000.00. */
export function buildSeries(index: IndexRecord): SeriesPoint[] {
  const points: SeriesPoint[] = [
    {
      key: '0',
      weekNumber: 0,
      label: 'Week 0',
      dateISO: index.launchDate,
      dateLabel: fmtDate(index.launchDate),
      indexLevel: M.INDEX_BASE,
      benchLevel: M.INDEX_BASE,
      indexCumPct: 0,
      benchCumPct: 0,
      alphaPct: 0,
      weeklyIndexPct: null,
      weeklyBenchPct: null,
    },
  ];

  computeLevels(index).forEach((lp) => {
    const snap = index.snapshots[lp.weekNumber - 1];
    points.push({
      key: String(lp.weekNumber),
      weekNumber: lp.weekNumber,
      label: `Week ${lp.weekNumber}`,
      dateISO: snap?.weekEnding ?? '',
      dateLabel: fmtDate(snap?.weekEnding ?? ''),
      indexLevel: lp.level,
      benchLevel: lp.bench,
      indexCumPct: (lp.level - M.INDEX_BASE) / 10,
      benchCumPct: (lp.bench - M.INDEX_BASE) / 10,
      alphaPct: M.cumulativeAlpha(lp.level, lp.bench) * 100,
      weeklyIndexPct: lp.weeklyLevelPct,
      weeklyBenchPct: lp.weeklyBenchPct,
    });
  });

  return points;
}

/* ────────────────────────── constituent breakdown ─────────────────────── */

export type ConstituentRow = {
  id: string;
  ticker: string;
  company: string;
  weightPct: number;
  launchPrice: number;
  latestPrice: number;
  cumDiv: number;
  adjFactor: number;
  totalReturnPct: number;
  /** W_i,0 × R_i,t — percentage points of total index return. */
  contributionPct: number;
  weeklyReturnPct: number | null;
  weeklyContributionBps: number | null;
};

export function buildConstituentRows(index: IndexRecord): ConstituentRow[] {
  const w = activeWeights(index);
  const latest = index.snapshots[index.snapshots.length - 1];
  const attribution = latest ? buildAttribution(index, index.snapshots.length) : null;

  return index.constituents.map((c, i) => {
    const p = latest
      ? priceOf(latest, c.id)
      : { close: c.launchPrice, cumDiv: 0, adjFactor: 1 };
    const ret = latest
      ? M.cumulativeTotalReturn(c.launchPrice, p.close, p.adjFactor, p.cumDiv)
      : 0;
    const attr = attribution?.entries.find((e) => e.id === c.id) ?? null;

    return {
      id: c.id,
      ticker: c.ticker,
      company: c.company,
      weightPct: (w[i] ?? 0) * 100,
      launchPrice: c.launchPrice,
      latestPrice: p.close,
      cumDiv: p.cumDiv,
      adjFactor: p.adjFactor,
      totalReturnPct: ret * 100,
      contributionPct: (w[i] ?? 0) * ret * 100,
      weeklyReturnPct: attr ? attr.weekReturnPct : null,
      weeklyContributionBps: attr ? attr.contributionBps : null,
    };
  });
}

/* ───────────────────────── weekly attribution ─────────────────────────── */

export type AttributionEntry = {
  id: string;
  ticker: string;
  company: string;
  startWeightPct: number;
  weekReturnPct: number;
  contributionPct: number;
  contributionBps: number;
};

export type AttributionSummary = {
  week: number;
  weekEnding: string;
  entries: AttributionEntry[];
  topDriver: AttributionEntry | null;
  topDrag: AttributionEntry | null;
  /** The index's own single-week move, in percent. */
  indexWeeklyPct: number;
  /** Σ of the individual contributions, in percent. */
  contributionTotalPct: number;
  /**
   * Difference between the two above, in basis points: dividends are carried in
   * the basket as cash (per the spec's R formula) and therefore do not compound
   * at r_i,t, so in dividend weeks the columns reconcile here rather than exactly.
   */
  cashEffectBps: number;
};

/** Single-week attribution for a logged week (1-based). */
export function buildAttribution(
  index: IndexRecord,
  week: number,
): AttributionSummary | null {
  const snap = index.snapshots[week - 1];
  if (!snap) return null;

  const w = activeWeights(index);
  const rPrev = index.constituents.map((c) => {
    const o = openingPrice(index, c, week);
    return M.cumulativeTotalReturn(c.launchPrice, o.close, o.adjFactor, o.cumDiv);
  });
  const weekReturns = index.constituents.map((c) => {
    const o = openingPrice(index, c, week);
    const p = priceOf(snap, c.id);
    return M.weeklyReturn(o.close, o.adjFactor, p.close, p.adjFactor, M.dividendDelta(o.cumDiv, p.cumDiv));
  });

  const rows = M.weeklyAttribution(w, rPrev, weekReturns);
  const entries: AttributionEntry[] = rows.map((row, i) => {
    const c = index.constituents[i];
    return {
      id: c.id,
      ticker: c.ticker,
      company: c.company,
      startWeightPct: row.startWeight * 100,
      weekReturnPct: row.weekReturn * 100,
      contributionPct: row.contribution * 100,
      contributionBps: row.contributionBps,
    };
  });

  const levels = computeLevels(index);
  const now = levels[week - 1];
  const prev = week > 1 ? levels[week - 2] : null;
  const prevLevel = prev ? prev.level : M.INDEX_BASE;
  const indexWeeklyPct = prevLevel > 0 ? (now.level / prevLevel - 1) * 100 : 0;
  const contributionTotalPct = entries.reduce((a, e) => a + e.contributionPct, 0);

  // Resolve the driver/drag on the *unsorted* array — indices line up with the
  // constituents there — then sort a copy for display.
  const d = M.topDriverIndex(rows);
  const g = M.topDragIndex(rows);

  return {
    week,
    weekEnding: snap.weekEnding,
    entries: [...entries].sort((a, b) => b.contributionPct - a.contributionPct),
    topDriver: d >= 0 ? entries[d] : null,
    topDrag: g >= 0 ? entries[g] : null,
    indexWeeklyPct,
    contributionTotalPct,
    cashEffectBps: (contributionTotalPct - indexWeeklyPct) * 100,
  };
}

/* ──────────────────────────── summary / KPIs ──────────────────────────── */

export type Summary = {
  hasData: boolean;
  indexLevel: number;
  indexCumPct: number;
  benchLevel: number;
  benchCumPct: number;
  alphaPct: number;
  weeklyIndexPct: number | null;
  weeklyBenchPct: number | null;
  latestWeek: number;
  latestDate: string | null;
  topDriver: AttributionEntry | null;
  topDrag: AttributionEntry | null;
  topMover: AttributionEntry | null;
  topMoverBps: number | null;
};

export function buildSummary(index: IndexRecord): Summary {
  const levels = computeLevels(index);
  const last = levels[levels.length - 1];

  const base: Summary = {
    hasData: false,
    indexLevel: M.INDEX_BASE,
    indexCumPct: 0,
    benchLevel: M.INDEX_BASE,
    benchCumPct: 0,
    alphaPct: 0,
    weeklyIndexPct: null,
    weeklyBenchPct: null,
    latestWeek: 0,
    latestDate: index.launchDate || null,
    topDriver: null,
    topDrag: null,
    topMover: null,
    topMoverBps: null,
  };
  if (!last) return base;

  const attr = buildAttribution(index, levels.length);
  // "Latest week top mover" = the week's biggest absolute index contribution.
  const mover =
    attr?.entries.reduce<AttributionEntry | null>(
      (best, e) =>
        !best || Math.abs(e.contributionPct) > Math.abs(best.contributionPct) ? e : best,
      null,
    ) ?? null;

  return {
    hasData: true,
    indexLevel: last.level,
    indexCumPct: (last.level - M.INDEX_BASE) / 10,
    benchLevel: last.bench,
    benchCumPct: (last.bench - M.INDEX_BASE) / 10,
    alphaPct: M.cumulativeAlpha(last.level, last.bench) * 100,
    weeklyIndexPct: last.weeklyLevelPct,
    weeklyBenchPct: last.weeklyBenchPct,
    latestWeek: last.weekNumber,
    latestDate: index.snapshots[index.snapshots.length - 1]?.weekEnding ?? null,
    topDriver: attr?.topDriver ?? null,
    topDrag: attr?.topDrag ?? null,
    topMover: mover,
    topMoverBps: mover ? mover.contributionBps : null,
  };
}

/* ─────────────────────────── live close preview ───────────────────────── */

export type PreviewResult = {
  ready: boolean;
  indexLevel: number;
  benchLevel: number;
  weeklyPct: number | null;
  alphaPct: number;
  note: string;
};

/**
 * What the new index value and weekly % change will be *before* the snapshot
 * is saved. Takes a draft snapshot (may be partial) and folds it in.
 */
export function previewWeeklyClose(index: IndexRecord, draft: WeeklySnapshot): PreviewResult {
  const missing = index.constituents.filter((c) => {
    const p = draft.prices[c.id];
    return !p || !(p.close > 0);
  });

  const levels = computeLevels(index, [...index.snapshots, draft]);
  const now = levels[levels.length - 1];
  const prev = levels[levels.length - 2] ?? null;
  const weeklyPct = prev && prev.level > 0 ? (now.level / prev.level - 1) * 100 : null;

  const ready = missing.length === 0 && !!draft.weekEnding && draft.benchmarkClose > 0;

  let note = '';
  if (missing.length > 0) {
    note = `Awaiting closing prices for ${missing.map((c) => c.ticker).join(', ')}`;
  } else if (!draft.weekEnding) {
    note = 'Awaiting week-ending date';
  } else if (draft.benchmarkClose <= 0) {
    note = 'Awaiting benchmark close';
  }

  return {
    ready,
    indexLevel: now.level,
    benchLevel: now.bench,
    weeklyPct,
    alphaPct: M.cumulativeAlpha(now.level, now.bench) * 100,
    note,
  };
}

/* ──────────────────────────── multi-index view ────────────────────────── */

export type LeaderboardRow = {
  id: string;
  name: string;
  versionLabel: string;
  status: IndexRecord['status'];
  benchmarkShort: string;
  weeks: number;
  latestDate: string | null;
  indexLevel: number | null;
  indexCumPct: number | null;
  benchCumPct: number | null;
  alphaPct: number | null;
};

export function buildLeaderboard(state: StudioState): LeaderboardRow[] {
  const rows = state.indexes.map((index) => {
    const summary = buildSummary(index);
    return {
      id: index.id,
      name: index.name,
      versionLabel: index.versionLabel,
      status: index.status,
      benchmarkShort: benchmarkShort(index),
      weeks: index.snapshots.length,
      latestDate: summary.latestDate,
      indexLevel: summary.hasData ? summary.indexLevel : null,
      indexCumPct: summary.hasData ? summary.indexCumPct : null,
      benchCumPct: summary.hasData ? summary.benchCumPct : null,
      alphaPct: summary.hasData ? summary.alphaPct : null,
    };
  });

  return rows.sort((a, b) => {
    if (a.alphaPct === null && b.alphaPct === null) return a.name.localeCompare(b.name);
    if (a.alphaPct === null) return 1;
    if (b.alphaPct === null) return -1;
    return b.alphaPct - a.alphaPct;
  });
}