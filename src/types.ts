/**
 * Domain model for "The A2 Investor — PSX Thematic Index Studio".
 *
 * Everything here is plain serialisable data: the entire application state is
 * stored verbatim in browser localStorage under the versioned key
 * `a2_investor_studio_v1` and round-trips through JSON import/export.
 */

export type RubricKey = 'eps' | 'roe' | 'div' | 'theme1' | 'theme2';

export type RubricScores = Record<RubricKey, number>;

/** 70/30 hybrid scoring rubric — 100 points max. */
export const RUBRIC_ORDER: readonly RubricKey[] = [
  'eps',
  'roe',
  'div',
  'theme1',
  'theme2',
] as const;

export const RUBRIC_MAX: Record<RubricKey, number> = {
  eps: 25, // YoY EPS Growth
  roe: 25, // Return on Equity
  div: 20, // Trailing 12M Dividend Yield
  theme1: 15, // Custom Thematic Metric 1
  theme2: 15, // Custom Thematic Metric 2
};

export const RUBRIC_LABEL: Record<RubricKey, string> = {
  eps: 'EPS Growth',
  roe: 'Return on Equity',
  div: 'Dividend Yield',
  theme1: 'Thematic 1',
  theme2: 'Thematic 2',
};

/** Fundamental leg of the rubric (eps + roe + div) — 70 points max. */
export const FUNDAMENTAL_KEYS: readonly RubricKey[] = ['eps', 'roe', 'div'] as const;
/** Thematic leg of the rubric (theme1 + theme2) — 30 points max. */
export const THEMATIC_KEYS: readonly RubricKey[] = ['theme1', 'theme2'] as const;

export const FUNDAMENTAL_MAX = 70;
export const THEMATIC_MAX = 30;
export const TOTAL_SCORE_MAX = 100;

export type Constituent = {
  id: string;
  ticker: string;
  company: string;
  /** P_{i,0} — launch price in PKR, frozen at Lock & Launch. */
  launchPrice: number;
  scores: RubricScores;
  /** W_{i,0} — frozen at Lock & Launch; null while the index is a DRAFT. */
  frozenWeight: number | null;
};

export type PriceEntry = {
  /** P_{i,t} — closing price for the week in PKR. */
  close: number;
  /** D_{i,t} — cumulative cash dividends per share since launch. */
  cumDiv: number;
  /** AdjFactor_{i,t} — bonus / split adjustment, defaults to 1.00. */
  adjFactor: number;
};

export type WeeklySnapshot = {
  weekNumber: number;
  /** ISO date (YYYY-MM-DD), the week-ending trading day. */
  weekEnding: string;
  /** B_t — benchmark closing value for the week. */
  benchmarkClose: number;
  /** One entry per constituent, keyed by constituent id. */
  prices: Record<string, PriceEntry>;
};

export type IndexStatus = 'DRAFT' | 'LOCKED';

export type BenchmarkKey = 'KSE100TR' | 'KMI30';

export const BENCHMARKS: Record<BenchmarkKey, { label: string; short: string }> = {
  KSE100TR: { label: 'KSE-100 Total Return', short: 'KSE-100TR' },
  KMI30: { label: 'KMI-30', short: 'KMI-30' },
};

export type IndexRecord = {
  id: string;
  name: string;
  /** Short thesis subtitle shown under the title. */
  subtitle: string;
  /** t = 0 launch date, ISO (YYYY-MM-DD). */
  launchDate: string;
  benchmark: BenchmarkKey;
  /** B_0 — benchmark launch value. */
  benchmarkLaunch: number;
  theme1Label: string;
  theme2Label: string;
  status: IndexStatus;
  /** e.g. "v1.0" — bumped by Unlock / Clone as v1.1. */
  versionLabel: string;
  capEnabled: boolean;
  /** Single-stock concentration cap, in percent (e.g. 25 = 25%). */
  capPct: number;
  constituents: Constituent[];
  snapshots: WeeklySnapshot[];
};

export type StudioState = {
  version: 1;
  activeIndexId: string;
  indexes: IndexRecord[];
};

export type WorkspaceTab = 'dashboard' | 'builder' | 'logger' | 'studio';

export function emptyScores(): RubricScores {
  return { eps: 0, roe: 0, div: 0, theme1: 0, theme2: 0 };
}

export function uid(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}${Date.now()
    .toString(36)
    .slice(-4)}`;
}