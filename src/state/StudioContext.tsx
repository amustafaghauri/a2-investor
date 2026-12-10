import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  type Dispatch,
  type ReactNode,
} from 'react';
import { buildDemoState } from '../data/demoData';
import {
  emptyScores,
  uid,
  type Constituent,
  type IndexRecord,
  type StudioState,
  type WeeklySnapshot,
} from '../types';
import { weightInfo } from '../utils/derive';
import { defaultCapFor } from '../utils/indexMath';
import { loadState, saveState } from '../utils/storage';
import { todayISO } from '../utils/format';

/* ──────────────────────────── factories ──────────────────────────────── */

export function createConstituent(): Constituent {
  return {
    id: uid('c'),
    ticker: '',
    company: '',
    launchPrice: 0,
    scores: emptyScores(),
    frozenWeight: null,
  };
}

export function createIndex(): IndexRecord {
  return {
    id: uid('idx'),
    name: 'Untitled Thematic Index',
    subtitle: 'Short thesis subtitle — one line on why this basket exists.',
    launchDate: todayISO(),
    benchmark: 'KSE100TR',
    benchmarkLaunch: 100_000,
    theme1Label: 'Sector Dominance',
    theme2Label: 'Everyday Footprint',
    status: 'DRAFT',
    versionLabel: 'v1.0',
    capEnabled: true,
    capPct: defaultCapFor(5),
    constituents: [
      { ...createConstituent(), ticker: 'TICKER A', company: 'Company name' },
      { ...createConstituent(), ticker: 'TICKER B', company: 'Company name' },
      { ...createConstituent(), ticker: 'TICKER C', company: 'Company name' },
    ],
    snapshots: [],
  };
}

/** The next weekly close form, pre-filled from the previous entry. */
export function createSnapshotDraft(index: IndexRecord): WeeklySnapshot {
  const prev = index.snapshots[index.snapshots.length - 1];
  const prices: WeeklySnapshot['prices'] = {};
  for (const c of index.constituents) {
    const p = prev?.prices[c.id];
    prices[c.id] = {
      close: p?.close ?? 0,
      cumDiv: p?.cumDiv ?? 0,
      adjFactor: p?.adjFactor ?? 1,
    };
  }
  return {
    weekNumber: index.snapshots.length + 1,
    weekEnding: todayISO(),
    benchmarkClose: prev?.benchmarkClose ?? index.benchmarkLaunch,
    prices,
  };
}

/** v1.0 → v1.1 → v1.2 … (falls back to v1.1 for anything unparseable). */
export function bumpVersion(label: string): string {
  const m = /^v(\d+)\.(\d+)$/.exec(label.trim());
  if (!m) return 'v1.1';
  return `v${m[1]}.${Number(m[2]) + 1}`;
}

function rebrand(name: string, oldLabel: string, newLabel: string): string {
  if (oldLabel && name.includes(oldLabel)) return name.replace(oldLabel, newLabel);
  return `${name} (${newLabel})`;
}

/* ───────────────────────────── reducer ───────────────────────────────── */

export type StudioAction =
  | { type: 'setActive'; id: string }
  | { type: 'addIndex'; index: IndexRecord }
  | { type: 'updateIndex'; id: string; patch: Partial<IndexRecord> }
  | { type: 'deleteIndex'; id: string }
  | { type: 'lockIndex'; id: string }
  | { type: 'unlockClone'; id: string }
  | { type: 'addConstituent'; id: string; constituent: Constituent }
  | { type: 'updateConstituent'; id: string; cid: string; patch: Partial<Constituent> }
  | { type: 'deleteConstituent'; id: string; cid: string }
  | {
      type: 'saveSnapshot';
      id: string;
      snapshot: WeeklySnapshot;
      /** null → append as the newest week; otherwise replace that week. */
      position: number | null;
    }
  | { type: 'deleteSnapshot'; id: string; weekIndex: number }
  | { type: 'replaceAll'; state: StudioState }
  | { type: 'resetDemo' };

function renumber(snaps: WeeklySnapshot[]): WeeklySnapshot[] {
  return snaps.map((s, i) => ({ ...s, weekNumber: i + 1 }));
}

function mapIndex(
  state: StudioState,
  id: string,
  fn: (index: IndexRecord) => IndexRecord,
): StudioState {
  return {
    ...state,
    indexes: state.indexes.map((index) => (index.id === id ? fn(index) : index)),
  };
}

export function studioReducer(state: StudioState, action: StudioAction): StudioState {
  switch (action.type) {
    case 'setActive':
      return state.indexes.some((i) => i.id === action.id)
        ? { ...state, activeIndexId: action.id }
        : state;

    case 'addIndex': {
      const indexes = [...state.indexes, action.index];
      return { ...state, indexes, activeIndexId: action.index.id };
    }

    case 'updateIndex':
      return mapIndex(state, action.id, (index) => ({ ...index, ...action.patch }));

    case 'deleteIndex': {
      let indexes = state.indexes.filter((i) => i.id !== action.id);
      if (indexes.length === 0) indexes = [createIndex()]; // never leave the studio empty
      const activeIndexId =
        state.activeIndexId === action.id ? indexes[0].id : state.activeIndexId;
      return { ...state, indexes, activeIndexId };
    }

    case 'lockIndex':
      return mapIndex(state, action.id, (index) => {
        const weights = weightInfo(index).weights;
        return {
          ...index,
          status: 'LOCKED',
          constituents: index.constituents.map((c, i) => ({
            ...c,
            frozenWeight: weights[i] ?? 0,
          })),
        };
      });

    case 'unlockClone': {
      const source = state.indexes.find((i) => i.id === action.id);
      if (!source) return state;
      const versionLabel = bumpVersion(source.versionLabel);
      const clone: IndexRecord = {
        ...source,
        id: uid('idx'),
        name: rebrand(source.name, source.versionLabel, versionLabel),
        versionLabel,
        status: 'DRAFT',
        constituents: source.constituents.map((c) => ({ ...c, frozenWeight: null })),
        snapshots: source.snapshots.map((s) => ({
          ...s,
          prices: Object.fromEntries(
            Object.entries(s.prices).map(([k, v]) => [k, { ...v }]),
          ),
        })),
      };
      return { ...state, indexes: [...state.indexes, clone], activeIndexId: clone.id };
    }

    case 'addConstituent':
      return mapIndex(state, action.id, (index) => ({
        ...index,
        constituents: [...index.constituents, action.constituent],
      }));

    case 'updateConstituent':
      return mapIndex(state, action.id, (index) => ({
        ...index,
        constituents: index.constituents.map((c) =>
          c.id === action.cid ? { ...c, ...action.patch } : c,
        ),
      }));

    case 'deleteConstituent':
      return mapIndex(state, action.id, (index) => ({
        ...index,
        constituents: index.constituents.filter((c) => c.id !== action.cid),
        snapshots: index.snapshots.map((s) => {
          const prices = { ...s.prices };
          delete prices[action.cid];
          return { ...s, prices };
        }),
      }));

    case 'saveSnapshot':
      return mapIndex(state, action.id, (index) => {
        const snaps = [...index.snapshots];
        if (action.position === null || action.position >= snaps.length) {
          snaps.push(action.snapshot);
        } else {
          snaps[action.position] = action.snapshot;
        }
        return { ...index, snapshots: renumber(snaps) };
      });

    case 'deleteSnapshot':
      return mapIndex(state, action.id, (index) => ({
        ...index,
        snapshots: renumber(index.snapshots.filter((_, i) => i !== action.weekIndex)),
      }));

    case 'replaceAll':
      return action.state;

    case 'resetDemo':
      return buildDemoState();

    default:
      return state;
  }
}

/* ────────────────────────────── context ─────────────────────────────── */

type StudioContextValue = {
  state: StudioState;
  dispatch: Dispatch<StudioAction>;
  activeIndex: IndexRecord;
  setActiveIndex: (id: string) => void;
  /** Convenience: patch the currently active index. */
  patchActiveIndex: (patch: Partial<IndexRecord>) => void;
};

const StudioContext = createContext<StudioContextValue | null>(null);

export function StudioProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(studioReducer, undefined, loadState);

  useEffect(() => {
    saveState(state);
  }, [state]);

  const activeIndex = useMemo(() => {
    return (
      state.indexes.find((i) => i.id === state.activeIndexId) ?? state.indexes[0]
    );
  }, [state.indexes, state.activeIndexId]);

  const setActiveIndex = useCallback((id: string) => {
    dispatch({ type: 'setActive', id });
  }, []);

  const patchActiveIndex = useCallback(
    (patch: Partial<IndexRecord>) => {
      dispatch({ type: 'updateIndex', id: activeIndex.id, patch });
    },
    [activeIndex.id],
  );

  const value = useMemo<StudioContextValue>(
    () => ({ state, dispatch, activeIndex, setActiveIndex, patchActiveIndex }),
    [state, activeIndex, setActiveIndex, patchActiveIndex],
  );

  return <StudioContext.Provider value={value}>{children}</StudioContext.Provider>;
}

export function useStudio(): StudioContextValue {
  const ctx = useContext(StudioContext);
  if (!ctx) throw new Error('useStudio must be used inside <StudioProvider>');
  return ctx;
}