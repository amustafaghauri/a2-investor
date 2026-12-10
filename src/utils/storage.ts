/**
 * Persistence layer — 100% local. Everything lives in browser localStorage
 * under the versioned key `a2_investor_studio_v1`, with JSON import/export for
 * backups. No backend, no telemetry, no network calls of any kind.
 *
 * Imported JSON is fully hydrated through `hydrateState`, so a hand-edited or
 * truncated backup can never crash the app: invalid pieces are coerced or
 * dropped and a clear error is reported instead.
 */

import { buildDemoState } from '../data/demoData';
import {
  RUBRIC_MAX,
  RUBRIC_ORDER,
  emptyScores,
  type Constituent,
  type IndexRecord,
  type PriceEntry,
  type RubricScores,
  type StudioState,
  type WeeklySnapshot,
} from '../types';
import { clampScore, normalizeScores } from './indexMath';

export const STORAGE_KEY = 'a2_investor_studio_v1';

/* ────────────────────────────── primitives ─────────────────────────────── */

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function num(v: unknown, fallback = 0): number {
  const n = typeof v === 'string' ? Number(v) : v;
  return typeof n === 'number' && Number.isFinite(n) ? n : fallback;
}

function str(v: unknown, fallback = ''): string {
  return typeof v === 'string' ? v : fallback;
}

function isoDate(v: unknown, fallback = ''): string {
  const s = str(v, fallback);
  return /^\d{4}-\d{2}-\d{2}/.test(s) ? s.slice(0, 10) : fallback;
}

/* ────────────────────────────── hydration ──────────────────────────────── */

function hydrateScores(raw: unknown): RubricScores {
  if (!isRecord(raw)) return emptyScores();
  const out = emptyScores();
  for (const key of RUBRIC_ORDER) {
    out[key] = clampScore(num(raw[key], 0), RUBRIC_MAX[key]);
  }
  return out;
}

function hydrateConstituent(raw: unknown, i: number): Constituent | null {
  if (!isRecord(raw)) return null;
  return {
    id: str(raw.id, `c_${i}_${Math.random().toString(36).slice(2, 7)}`),
    ticker: str(raw.ticker, `STOCK${i + 1}`).toUpperCase(),
    company: str(raw.company, 'Unnamed company'),
    launchPrice: Math.max(0, num(raw.launchPrice, 0)),
    scores: hydrateScores(raw.scores),
    frozenWeight:
      typeof raw.frozenWeight === 'number' && Number.isFinite(raw.frozenWeight)
        ? Math.max(0, raw.frozenWeight)
        : null,
  };
}

function hydratePriceEntry(raw: unknown): PriceEntry {
  const rec = isRecord(raw) ? raw : {};
  return {
    close: Math.max(0, num(rec.close, 0)),
    cumDiv: Math.max(0, num(rec.cumDiv, 0)),
    adjFactor: num(rec.adjFactor, 1) > 0 ? num(rec.adjFactor, 1) : 1,
  };
}

function hydrateSnapshot(raw: unknown, i: number): WeeklySnapshot | null {
  if (!isRecord(raw)) return null;
  const prices: Record<string, PriceEntry> = {};
  if (isRecord(raw.prices)) {
    for (const [id, entry] of Object.entries(raw.prices)) {
      prices[id] = hydratePriceEntry(entry);
    }
  }
  return {
    weekNumber: num(raw.weekNumber, i + 1),
    weekEnding: isoDate(raw.weekEnding, ''),
    benchmarkClose: Math.max(0, num(raw.benchmarkClose, 0)),
    prices,
  };
}

function hydrateIndex(raw: unknown, i: number): IndexRecord | null {
  if (!isRecord(raw)) return null;

  const constituentsRaw = Array.isArray(raw.constituents) ? raw.constituents : [];
  const constituents = constituentsRaw
    .map((c, idx) => hydrateConstituent(c, idx))
    .filter((c): c is Constituent => c !== null);

  const snapshotsRaw = Array.isArray(raw.snapshots) ? raw.snapshots : [];
  const snapshots = snapshotsRaw
    .map((s, idx) => hydrateSnapshot(s, idx))
    .filter((s): s is WeeklySnapshot => s !== null)
    .map((s, idx) => ({ ...s, weekNumber: idx + 1 })); // keep numbering contiguous

  const status = raw.status === 'LOCKED' ? 'LOCKED' : 'DRAFT';
  const capPct = clampScore(num(raw.capPct, 25), 100);

  return {
    id: str(raw.id, `idx_${i}_${Math.random().toString(36).slice(2, 7)}`),
    name: str(raw.name, `Untitled Index ${i + 1}`),
    subtitle: str(raw.subtitle, ''),
    launchDate: isoDate(raw.launchDate, ''),
    benchmark: raw.benchmark === 'KMI30' ? 'KMI30' : 'KSE100TR',
    benchmarkLaunch: Math.max(0, num(raw.benchmarkLaunch, 1000)),
    theme1Label: str(raw.theme1Label, 'Thematic Metric 1'),
    theme2Label: str(raw.theme2Label, 'Thematic Metric 2'),
    status,
    versionLabel: str(raw.versionLabel, 'v1.0'),
    capEnabled: raw.capEnabled !== false,
    capPct: capPct > 0 ? capPct : 25,
    constituents,
    snapshots,
  };
}

/**
 * Coerces unknown JSON into a valid StudioState, or returns null when the
 * payload carries no usable index at all.
 */
export function hydrateState(raw: unknown): StudioState | null {
  if (!isRecord(raw)) return null;
  const indexesRaw = Array.isArray(raw.indexes) ? raw.indexes : [];
  const indexes = indexesRaw
    .map((r, i) => hydrateIndex(r, i))
    .filter((r): r is IndexRecord => r !== null);
  if (indexes.length === 0) return null;

  const requestedId = str(raw.activeIndexId, '');
  const activeIndexId = indexes.some((r) => r.id === requestedId)
    ? requestedId
    : indexes[0].id;

  return {
    version: 1,
    activeIndexId,
    indexes,
  };
}

export function isValidState(value: unknown): value is StudioState {
  return hydrateState(value) !== null;
}

/* ──────────────────────────── load / save ─────────────────────────────── */

export function loadState(): StudioState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return buildDemoState();
    return hydrateState(JSON.parse(raw)) ?? buildDemoState();
  } catch {
    return buildDemoState();
  }
}

export function saveState(state: StudioState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage full / private mode — the app keeps working in memory.
  }
}

export function clearState(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* noop */
  }
}

/* ────────────────────────── JSON import / export ──────────────────────── */

export function serializeState(state: StudioState): string {
  return JSON.stringify(state, null, 2);
}

/** Downloads the whole studio as a pretty-printed JSON backup. */
export function exportStateFile(state: StudioState): string {
  const stamp = new Date().toISOString().slice(0, 10);
  const filename = `a2-investor-backup-${stamp}.json`;
  const blob = new Blob([serializeState(state)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return filename;
}

export type ImportResult =
  | { ok: true; state: StudioState }
  | { ok: false; error: string };

/** Reads + validates a JSON backup chosen by the operator. */
export async function readStateFile(file: File): Promise<ImportResult> {
  try {
    const text = await file.text();
    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch {
      return { ok: false, error: `${file.name} is not valid JSON.` };
    }
    const state = hydrateState(parsed);
    if (!state) {
      return {
        ok: false,
        error: `${file.name} contains no recognisable index data (expected an "indexes" array).`,
      };
    }
    return { ok: true, state };
  } catch {
    return { ok: false, error: `Could not read ${file.name}.` };
  }
}

/** Re-derives the frozen weights of a demo-style record (used by tests/tools). */
export function scoresOf(c: Constituent): RubricScores {
  return normalizeScores(c.scores);
}