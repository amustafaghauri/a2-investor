import { Info } from 'lucide-react';
import { useStudio } from '../../state/StudioContext';
import { WeeklyCloseForm } from './WeeklyCloseForm';
import { SnapshotList } from './SnapshotList';

export function Logger() {
  const { activeIndex } = useStudio();

  return (
    <div className="space-y-5">
      {activeIndex.status === 'DRAFT' ? (
        <div className="flex items-start gap-2.5 rounded-xl border border-edge bg-inset/50 px-4 py-3 text-[11px] leading-relaxed text-steel">
          <Info size={14} className="mt-0.5 shrink-0 text-mint" />
          <span>
            <strong className="text-ink">{activeIndex.name}</strong> is still a{' '}
            <strong className="text-ink">Draft</strong> — weights are live and will shift if you
            re-score it, which would also move these historical values. Lock &amp; Launch in the
            Index Builder to freeze W₀ and P₀ before you start weekly tracking.
          </span>
        </div>
      ) : null}

      <WeeklyCloseForm
        key={`${activeIndex.id}:${activeIndex.snapshots.length}:${activeIndex.constituents.length}`}
      />
      <SnapshotList />
    </div>
  );
}