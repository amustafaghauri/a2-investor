/**
 * Pre-loaded demo dataset — seeded into localStorage on first load so every
 * chart, table and PNG export card renders immediately.
 *
 * "The Fauji Index (Pilot v1.0)" — LOCKED, 5 PSX constituents, 4 logged weekly
 * closes including a PKR 8.00 cash dividend on FFC inside week 3 so the total
 * return math and the weekly attribution have something real to chew on.
 */

import { computeWeights, totalScore } from '../utils/indexMath';
import type { Constituent, IndexRecord, StudioState, WeeklySnapshot } from '../types';

const DEMO_INDEX_ID = 'idx_fauji_pilot_v1';

type Seed = [
  id: string,
  ticker: string,
  company: string,
  launchPrice: number,
  scores: [number, number, number, number, number],
];

const SEEDS: Seed[] = [
  ['ffc', 'FFC', 'Fauji Fertilizer Co.', 365.0, [22, 23, 18, 15, 14]], // 92
  ['mari', 'MARI', 'Mari Energies Ltd.', 540.0, [24, 24, 14, 15, 11]], // 88
  ['fccl', 'FCCL', 'Fauji Cement Co.', 38.5, [19, 17, 10, 12, 13]], // 71
  ['akbl', 'AKBL', 'Askari Bank Ltd.', 41.2, [18, 19, 14, 11, 13]], // 75
  ['ffl', 'FFL', 'Fauji Foods Ltd.', 15.8, [16, 11, 0, 10, 14]], // 51
];

type WeekSeed = {
  weekEnding: string;
  benchmarkClose: number;
  prices: Record<string, [close: number, cumDiv: number, adjFactor: number]>;
};

const WEEK_SEEDS: WeekSeed[] = [
  {
    weekEnding: '2026-11-13',
    benchmarkClose: 115_820,
    prices: {
      ffc: [371.5, 0, 1],
      mari: [552, 0, 1],
      fccl: [38.1, 0, 1],
      akbl: [41.95, 0, 1],
      ffl: [15.6, 0, 1],
    },
  },
  {
    weekEnding: '2026-11-20',
    benchmarkClose: 116_940,
    prices: {
      ffc: [378.2, 0, 1],
      mari: [561.5, 0, 1],
      fccl: [39.05, 0, 1],
      akbl: [41.4, 0, 1],
      ffl: [15.95, 0, 1],
    },
  },
  {
    weekEnding: '2026-11-27',
    benchmarkClose: 117_610,
    prices: {
      ffc: [384, 8, 1], // ← PKR 8.00 cash dividend lands here
      mari: [548.75, 0, 1],
      fccl: [39.8, 0, 1],
      akbl: [42.3, 0, 1],
      ffl: [16.4, 0, 1],
    },
  },
  {
    weekEnding: '2026-12-04',
    benchmarkClose: 118_430,
    prices: {
      ffc: [392.6, 8, 1],
      mari: [571.2, 0, 1],
      fccl: [39.2, 0, 1],
      akbl: [43.15, 0, 1],
      ffl: [16.05, 0, 1],
    },
  },
];

function buildConstituents(): Constituent[] {
  const list: Constituent[] = SEEDS.map(([id, ticker, company, launchPrice, s]) => ({
    id,
    ticker,
    company,
    launchPrice,
    scores: { eps: s[0], roe: s[1], div: s[2], theme1: s[3], theme2: s[4] },
    frozenWeight: null,
  }));

  // The demo ships LOCKED, so W_i,0 is frozen at seed time using the very same
  // engine the builder runs — cap 25% with n = 5 binds on nobody.
  const weights = computeWeights(
    list.map((c) => totalScore(c.scores)),
    true,
    25,
  ).weights;
  list.forEach((c, i) => {
    c.frozenWeight = weights[i];
  });
  return list;
}

function buildSnapshots(): WeeklySnapshot[] {
  return WEEK_SEEDS.map((week, i) => ({
    weekNumber: i + 1,
    weekEnding: week.weekEnding,
    benchmarkClose: week.benchmarkClose,
    prices: Object.fromEntries(
      SEEDS.map(([id]) => {
        const [close, cumDiv, adjFactor] = week.prices[id];
        return [id, { close, cumDiv, adjFactor }];
      }),
    ),
  }));
}

export function buildDemoIndex(): IndexRecord {
  return {
    id: DEMO_INDEX_ID,
    name: 'The Fauji Index (Pilot v1.0)',
    subtitle:
      'Conglomerates with an everyday footprint — fertiliser, energy, cement, banking and food, scored on the 70/30 rubric.',
    launchDate: '2026-11-06',
    benchmark: 'KSE100TR',
    benchmarkLaunch: 114_500,
    theme1Label: 'Sector Dominance',
    theme2Label: 'Everyday Footprint',
    status: 'LOCKED',
    versionLabel: 'v1.0',
    capEnabled: true,
    capPct: 25,
    constituents: buildConstituents(),
    snapshots: buildSnapshots(),
  };
}

/** Freshly seeded studio state. */
export function buildDemoState(): StudioState {
  return {
    version: 1,
    activeIndexId: DEMO_INDEX_ID,
    indexes: [buildDemoIndex()],
  };
}

export const DEMO_INDEX_ID_EXPORT = DEMO_INDEX_ID;