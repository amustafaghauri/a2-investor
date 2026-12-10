import { describe, expect, it } from 'vitest';
import { buildDemoState } from '../data/demoData';
import type { StudioState } from '../types';
import { hydrateState, isValidState, readStateFile, serializeState } from './storage';

/**
 * Persistence round-trip: `serializeState` is exactly what Export JSON writes,
 * and `readStateFile` is exactly what Import JSON runs (JSON.parse → hydrateState).
 * Anything exported must import back unchanged.
 */
describe('JSON import / export round-trip', () => {
  it('re-imports its own export without losing a single field', async () => {
    const original = buildDemoState();
    const file = new File([serializeState(original)], 'a2-investor-backup-test.json', {
      type: 'application/json',
    });

    const result = await readStateFile(file);
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    // ids, weights, scores, prices and dates must all survive the trip
    expect(result.state.indexes).toEqual(original.indexes);
    expect(result.state.activeIndexId).toBe(original.activeIndexId);
  });

  it('accepts a hand-written payload and keeps the demo shape', () => {
    const parsed: unknown = JSON.parse(serializeState(buildDemoState()));
    expect(isValidState(parsed)).toBe(true);
    const state = hydrateState(parsed)!;
    expect(state.version).toBe(1);
    expect(state.indexes[0].constituents).toHaveLength(5);
    expect(state.indexes[0].snapshots).toHaveLength(4);
  });
});

describe('import validation', () => {
  it('rejects files that are not JSON', async () => {
    const file = new File(['not json at all {'], 'broken.json', { type: 'application/json' });
    const result = await readStateFile(file);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error).toContain('not valid JSON');
  });

  it('rejects JSON with no recognisable index data', async () => {
    const file = new File([JSON.stringify({ hello: 'world' })], 'empty.json', {
      type: 'application/json',
    });
    const result = await readStateFile(file);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error).toContain('indexes');
  });

  it('refuses a payload with an empty index list', () => {
    expect(hydrateState({ version: 1, activeIndexId: 'x', indexes: [] })).toBeNull();
    expect(hydrateState(null)).toBeNull();
    expect(hydrateState(42)).toBeNull();
    expect(isValidState('nope')).toBe(false);
  });
});

describe('hydration hardening', () => {
  it('coerces a truncated record instead of crashing', () => {
    const dirty = {
      indexes: [
        {
          id: 'x1',
          name: 'Half Written Index',
          status: 'LOCKED',
          benchmark: 'NOT_A_BENCHMARK',
          benchmarkLaunch: '114500',
          constituents: [
            { id: 'c1', ticker: 'ffc', launchPrice: '365', scores: { eps: 999, roe: -3 } },
            { junk: true },
          ],
          snapshots: [
            { weekEnding: '2026-11-13', benchmarkClose: 115820, prices: { c1: { close: '371.5' } } },
            { weekEnding: 'not-a-date' },
          ],
        },
      ],
    };

    const state = hydrateState(dirty);
    expect(state).not.toBeNull();
    const index = state!.indexes[0];

    // unknown benchmark falls back; numeric strings are parsed
    expect(index.benchmark).toBe('KSE100TR');
    expect(index.benchmarkLaunch).toBe(114500);

    // scores are clamped to their category maxima
    expect(index.constituents[0].scores.eps).toBe(25);
    expect(index.constituents[0].scores.roe).toBe(0);
    expect(index.constituents[0].ticker).toBe('FFC');
    expect(index.constituents[0].launchPrice).toBe(365);

    // rows with missing fields are coerced to safe defaults, never crash the app
    expect(index.constituents).toHaveLength(2);
    expect(index.constituents[1].frozenWeight).toBeNull();

    // week numbering stays contiguous whatever the payload claims
    expect(index.snapshots.map((s) => s.weekNumber)).toEqual([1, 2]);
    expect(index.snapshots[0].prices.c1.close).toBe(371.5);
    expect(index.snapshots[0].prices.c1.adjFactor).toBe(1);
  });

  it('falls back to the first index when the active id is unknown', () => {
    const state = hydrateState({
      activeIndexId: 'does-not-exist',
      indexes: [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }],
    }) as StudioState;
    expect(state.activeIndexId).toBe('a');
    expect(state.indexes).toHaveLength(2);
  });
});