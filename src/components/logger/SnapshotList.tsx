import { useMemo, useState } from 'react';
import { ChevronDown, Pencil, Save, Trash2, X } from 'lucide-react';
import { useStudio } from '../../state/StudioContext';
import { buildAttribution, computeLevels } from '../../utils/derive';
import { fmtDate, fmtPts, fmtPct } from '../../utils/format';
import type { WeeklySnapshot } from '../../types';
import { Button } from '../ui/Button';
import { Badge, Delta, EmptyState, Modal, Panel, PanelHeader } from '../ui/Panel';
import { SnapshotEditor } from './SnapshotEditor';

export function SnapshotList() {
  const { activeIndex, dispatch } = useStudio();
  const levels = useMemo(() => computeLevels(activeIndex), [activeIndex]);
  const attribution = useMemo(
    () => activeIndex.snapshots.map((_, i) => buildAttribution(activeIndex, i + 1)),
    [activeIndex],
  );

  const [openWeek, setOpenWeek] = useState<number | null>(null);
  const [draft, setDraft] = useState<WeeklySnapshot | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<number | null>(null);

  const count = activeIndex.snapshots.length;

  function startEdit(i: number) {
    const snap = activeIndex.snapshots[i];
    setOpenWeek(i);
    setDraft({
      ...snap,
      prices: Object.fromEntries(
        Object.entries(snap.prices).map(([k, v]) => [k, { ...v }]),
      ),
    });
  }

  function closeEdit() {
    setOpenWeek(null);
    setDraft(null);
  }

  return (
    <Panel padded={false}>
      <div className="px-6 pt-6">
        <PanelHeader
          title="Historical Snapshots"
          subtitle="Expand any week to inspect, edit or delete the close — every chart and graphic recomputes from these entries"
          action={<Badge tone="neutral">{count} week{count === 1 ? '' : 's'}</Badge>}
        />
      </div>

      <div className="mt-5 px-6 pb-6">
        {count === 0 ? (
          <EmptyState
            title="No weekly closes logged yet"
            body="Once you save the first snapshot, Week 1 attribution, the performance chart and the Creator Studio graphics all populate automatically."
          />
        ) : (
          <div className="space-y-2">
            {activeIndex.snapshots
              .map((snap, i) => ({ snap, i }))
              .reverse()
              .map(({ snap, i }) => {
                const lp = levels[i];
                const attr = attribution[i];
                const expanded = openWeek === i;
                return (
                  <div
                    key={`${snap.weekNumber}-${snap.weekEnding}`}
                    className={`overflow-hidden rounded-xl border transition-colors ${
                      expanded ? 'border-mint/30 bg-mint/[0.04]' : 'border-edge bg-inset/30'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => (expanded ? closeEdit() : startEdit(i))}
                      className="focus-ring flex w-full items-center gap-4 px-4 py-3.5 text-left transition-colors hover:bg-white/[0.02]"
                    >
                      <ChevronDown
                        size={15}
                        className={`shrink-0 text-steel transition-transform duration-200 ${
                          expanded ? 'rotate-180 text-mint' : ''
                        }`}
                      />
                      <span className="num w-16 shrink-0 text-xs font-semibold text-ink">
                        Week {snap.weekNumber}
                      </span>
                      <span className="num w-28 shrink-0 text-xs text-steel">
                        {fmtDate(snap.weekEnding)}
                      </span>
                      <span className="num w-28 shrink-0 text-right text-xs font-semibold text-ink">
                        {fmtPts(lp?.level)} pts
                      </span>
                      <span className="w-20 shrink-0 text-right">
                        <Delta value={lp?.weeklyLevelPct ?? null} size="sm" />
                      </span>
                      <span className="w-20 shrink-0 text-right">
                        <Delta value={lp ? (lp.level - 1000) / 10 : null} size="sm" />
                      </span>
                      <span className="ml-auto hidden items-center gap-2 lg:flex">
                        {attr?.topDriver ? (
                          <Badge tone="mint">
                            ▲ {attr.topDriver.ticker} {fmtPct(attr.topDriver.weekReturnPct, { dp: 1 })}
                          </Badge>
                        ) : null}
                        {attr?.topDrag ? (
                          <Badge tone="coral">
                            ▼ {attr.topDrag.ticker} {fmtPct(attr.topDrag.weekReturnPct, { dp: 1 })}
                          </Badge>
                        ) : null}
                      </span>
                      <Pencil size={13} className="ml-2 shrink-0 text-steel" />
                    </button>

                    {expanded && draft ? (
                      <div className="border-t border-edge px-4 pb-4 pt-4">
                        <SnapshotEditor
                          index={activeIndex}
                          draft={draft}
                          weekLabel={`Week ${snap.weekNumber}`}
                          onChange={setDraft}
                          footer={
                            <div className="flex flex-wrap items-center justify-between gap-3">
                              <Button
                                size="sm"
                                variant="danger"
                                icon={<Trash2 size={13} />}
                                onClick={() => setConfirmDelete(i)}
                              >
                                Delete week {snap.weekNumber}
                              </Button>
                              <div className="flex items-center gap-2">
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  icon={<X size={13} />}
                                  onClick={closeEdit}
                                >
                                  Cancel
                                </Button>
                                <Button
                                  size="sm"
                                  variant="primary"
                                  icon={<Save size={13} />}
                                  onClick={() => {
                                    dispatch({
                                      type: 'saveSnapshot',
                                      id: activeIndex.id,
                                      snapshot: { ...draft, weekNumber: snap.weekNumber },
                                      position: i,
                                    });
                                    closeEdit();
                                  }}
                                >
                                  Save changes
                                </Button>
                              </div>
                            </div>
                          }
                        />
                      </div>
                    ) : null}
                  </div>
                );
              })}
          </div>
        )}
      </div>

      <Modal
        open={confirmDelete !== null}
        onClose={() => setConfirmDelete(null)}
        title={`Delete week ${confirmDelete !== null ? activeIndex.snapshots[confirmDelete]?.weekNumber : ''}?`}
        footer={
          <>
            <Button size="sm" variant="ghost" onClick={() => setConfirmDelete(null)}>
              Keep it
            </Button>
            <Button
              size="sm"
              variant="danger"
              icon={<Trash2 size={13} />}
              onClick={() => {
                if (confirmDelete !== null) {
                  dispatch({ type: 'deleteSnapshot', id: activeIndex.id, weekIndex: confirmDelete });
                }
                setConfirmDelete(null);
                closeEdit();
              }}
            >
              Delete snapshot
            </Button>
          </>
        }
      >
        This removes the week and renumbers the remaining snapshots so Week # stays contiguous.
        All charts, the leaderboard and the Creator Studio graphics recompute immediately.
      </Modal>
    </Panel>
  );
}