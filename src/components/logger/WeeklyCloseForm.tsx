import { useMemo, useState, type ReactNode } from 'react';
import { Check, Plus } from 'lucide-react';
import { createSnapshotDraft, useStudio } from '../../state/StudioContext';
import { previewWeeklyClose } from '../../utils/derive';
import { fmtBps, fmtDate, fmtPts, fmtPct } from '../../utils/format';
import type { WeeklySnapshot } from '../../types';
import { Button } from '../ui/Button';
import { Badge, Delta, Panel, PanelHeader } from '../ui/Panel';
import { SnapshotEditor } from './SnapshotEditor';

export function WeeklyCloseForm() {
  const { activeIndex, dispatch } = useStudio();
  const [draft, setDraft] = useState<WeeklySnapshot>(() => createSnapshotDraft(activeIndex));
  const preview = useMemo(() => previewWeeklyClose(activeIndex, draft), [activeIndex, draft]);
  const weekNumber = activeIndex.snapshots.length + 1;

  return (
    <Panel>
      <PanelHeader
        title="Log New Weekly Close"
        subtitle={`Auto-incremented to Week ${weekNumber} · cumulative dividends and adjustment factors carry forward from the previous entry`}
        action={
          <span className="inline-flex items-center gap-1.5 rounded-full border border-mint/30 bg-mint/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-mint">
            <Plus size={11} /> Week {weekNumber}
          </span>
        }
      />

      <div className="mt-5">
        <SnapshotEditor
          index={activeIndex}
          draft={draft}
          weekLabel={`Week ${weekNumber} (new)`}
          onChange={setDraft}
        />
      </div>

      {/* live preview bar */}
      <div
        className={`mt-4 rounded-xl border px-5 py-4 ${
          preview.ready
            ? 'border-mint/25 bg-mint/[0.06] glow-mint'
            : 'border-edge bg-inset/40'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-6">
          <div className="flex items-center gap-2">
            <span className="text-[9px] font-semibold uppercase tracking-[0.16em] text-steel">
              Live preview
            </span>
            <Badge tone={preview.ready ? 'mint' : 'neutral'}>
              {preview.ready ? 'Ready to save' : 'Awaiting input'}
            </Badge>
          </div>

          {preview.ready ? (
            <div className="flex flex-wrap items-center gap-8">
              <PreviewStat label="New Index Value" value={`${fmtPts(preview.indexLevel)} pts`} />
              <PreviewStat
                label="Weekly % Change"
                valueNode={<Delta value={preview.weeklyPct} size="md" />}
              />
              <PreviewStat label={`Benchmark (${fmtDate(draft.weekEnding)})`} value={`${fmtPts(preview.benchLevel)} pts`} />
              <PreviewStat label="Cumulative Net Alpha" valueNode={<Delta value={preview.alphaPct} size="md" />} />
            </div>
          ) : (
            <p className="text-[11px] text-steel">{preview.note}</p>
          )}

          <Button
            variant="primary"
            size="lg"
            icon={<Check size={15} />}
            disabled={!preview.ready}
            onClick={() =>
              dispatch({
                type: 'saveSnapshot',
                id: activeIndex.id,
                snapshot: { ...draft, weekNumber },
                position: null,
              })
            }
          >
            Save Weekly Snapshot
          </Button>
        </div>

        {preview.ready && preview.weeklyPct !== null ? (
          <p className="mt-3 border-t border-edge/60 pt-3 text-[10px] text-steel">
            Week {weekNumber} · {fmtDate(draft.weekEnding)} — basket moves{' '}
            <span className="num text-ink">{fmtPct(preview.weeklyPct)}</span> and the normalized
            benchmark sits at{' '}
            <span className="num text-ink">{fmtPts(preview.benchLevel)}</span>. Attribution will
            recompute automatically after saving.
            <span className="num ml-1 text-steel/70">
              ({fmtBps((preview.weeklyPct ?? 0) * 100)})
            </span>
          </p>
        ) : null}
      </div>
    </Panel>
  );
}

function PreviewStat({
  label,
  value,
  valueNode,
}: {
  label: string;
  value?: string;
  valueNode?: ReactNode;
}) {
  return (
    <div>
      <div className="text-[8px] font-semibold uppercase tracking-[0.16em] text-steel">
        {label}
      </div>
      <div className="num mt-1 text-lg font-semibold text-ink">
        {valueNode ?? value ?? '—'}
      </div>
    </div>
  );
}