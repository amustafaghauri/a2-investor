import { useMemo, useState } from 'react';
import { AlertTriangle, Copy, Info, Lock } from 'lucide-react';
import { useStudio } from '../../state/StudioContext';
import { defaultCapFor, totalScore } from '../../utils/indexMath';
import { fmtWeight } from '../../utils/format';
import { weightInfo } from '../../utils/derive';
import { Button } from '../ui/Button';
import { Badge, Modal, Panel, PanelHeader } from '../ui/Panel';
import { NumberInput, Toggle } from '../ui/Inputs';
import { IndexConfigForm } from './IndexConfigForm';
import { ScoringMatrix } from './ScoringMatrix';

export function Builder() {
  const { activeIndex, patchActiveIndex, dispatch } = useStudio();
  const locked = activeIndex.status === 'LOCKED';
  const info = useMemo(() => weightInfo(activeIndex), [activeIndex]);
  const [lockOpen, setLockOpen] = useState(false);
  const [cloneOpen, setCloneOpen] = useState(false);

  const n = activeIndex.constituents.length;
  const specDefault = defaultCapFor(n);
  const minFeasiblePct = n > 0 ? 100 / n : 100;
  const capInfeasible = activeIndex.capEnabled && activeIndex.capPct < minFeasiblePct - 1e-9;

  const validation = useMemo(() => {
    const issues: string[] = [];
    if (!activeIndex.name.trim()) issues.push('The index needs a name.');
    if (!activeIndex.launchDate) issues.push('Set the launch date (t = 0).');
    if (activeIndex.benchmarkLaunch <= 0) issues.push('Benchmark launch value B₀ must be above zero.');
    if (n === 0) issues.push('Add at least one constituent.');
    activeIndex.constituents.forEach((c, i) => {
      if (!c.ticker.trim()) issues.push(`Row ${i + 1} is missing a ticker.`);
      if (!(c.launchPrice > 0)) issues.push(`Row ${i + 1} (${c.ticker || 'untitled'}) needs a launch price above zero.`);
    });
    return issues;
  }, [activeIndex, n]);

  const cappedCount = info.capped.filter(Boolean).length;
  const largest = info.liveWeights.length ? Math.max(...info.liveWeights) * 100 : 0;
  const scoresSum = activeIndex.constituents.reduce((a, c) => a + totalScore(c.scores), 0);

  return (
    <div className="space-y-5">
      <IndexConfigForm />

      <ScoringMatrix />

      {/* ─ concentration cap ─────────────────────────────────────────── */}
      <Panel>
        <PanelHeader
          title="Concentration Cap & Weight Redistribution"
          subtitle="Iteratively clamp any constituent above the cap and redistribute the excess by relative score"
          action={
            <Badge tone={activeIndex.capEnabled ? 'mint' : 'neutral'}>
              {activeIndex.capEnabled ? `Cap ${fmtWeight(activeIndex.capPct)}%` : 'Cap disabled'}
            </Badge>
          }
        />

        <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,320px)_1fr]">
          <div className="space-y-4">
            <Toggle
              checked={activeIndex.capEnabled}
              disabled={locked}
              onChange={(v) => patchActiveIndex({ capEnabled: v })}
              label="Enforce single-stock concentration cap"
              hint="W_i,0 can never exceed the cap"
            />

            <div>
              <div className="flex items-baseline justify-between">
                <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-steel">
                  Cap threshold
                </span>
                <button
                  type="button"
                  disabled={locked}
                  onClick={() => patchActiveIndex({ capPct: specDefault })}
                  className="focus-ring rounded-md text-[10px] font-semibold text-mint transition-opacity hover:opacity-80 disabled:opacity-30"
                >
                  Use spec default ({specDefault}% for n={n})
                </button>
              </div>
              <div className="mt-1.5">
                <NumberInput
                  value={activeIndex.capPct}
                  disabled={locked || !activeIndex.capEnabled}
                  min={1}
                  max={100}
                  dp={1}
                  suffix="%"
                  ariaLabel="Concentration cap percent"
                  onChange={(v) => patchActiveIndex({ capPct: v })}
                />
              </div>
              <p className="mt-2 text-[10px] leading-relaxed text-steel">
                Feasible range for a {n}-name basket:{' '}
                <span className="num text-ink">{fmtWeight(minFeasiblePct)}%</span> – 100.0%. Below
                1/n the cap cannot sum to 100%, so the engine raises it automatically.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Stat label="Constituents" value={String(n)} />
            <Stat label="Total score" value={`${scoresSum}`} sub="Σ of rubric points" />
            <Stat
              label="Names clamped"
              value={`${cappedCount}`}
              sub={activeIndex.capEnabled ? 'at the cap' : 'cap disabled'}
              highlight={cappedCount > 0}
            />
            <Stat
              label="Largest final weight"
              value={`${fmtWeight(largest)}%`}
              sub={largest > activeIndex.capPct && activeIndex.capEnabled ? 'infeasible cap' : 'within cap'}
            />
          </div>
        </div>

        {capInfeasible ? (
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-coral/25 bg-coral/[0.08] px-4 py-3 text-[11px] leading-relaxed text-coral">
            <AlertTriangle size={14} className="mt-0.5 shrink-0" />
            <span>
              A {fmtWeight(activeIndex.capPct)}% cap is impossible with {n} constituents — the
              smallest feasible cap is {fmtWeight(minFeasiblePct)}%. The engine is applying{' '}
              <strong>{fmtWeight(minFeasiblePct)}%</strong> and weighting the basket equally.
            </span>
          </div>
        ) : null}

        {activeIndex.capEnabled && cappedCount > 0 ? (
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-mint/25 bg-mint/[0.07] px-4 py-3 text-[11px] leading-relaxed text-mint">
            <Info size={14} className="mt-0.5 shrink-0" />
            <span>
              {cappedCount} constituent{cappedCount === 1 ? ' was' : 's were'} clamped to{' '}
              {fmtWeight(info.capResult.effectiveCapPct)}% and the excess redistributed across the
              remaining names in proportion to their scores. Raw vs. capped weights are shown side
              by side in the matrix above. Converged in {info.capResult.iterations} iteration
              {info.capResult.iterations === 1 ? '' : 's'}.
            </span>
          </div>
        ) : null}
      </Panel>

      {/* ── lock & launch ────────────────────────────────────────────── */}
      <Panel glow={locked}>
        <div className="flex flex-col items-start justify-between gap-5 md:flex-row md:items-center">
          <div className="max-w-xl">
            <h3 className="text-[15px] font-semibold tracking-[-0.02em] text-ink">
              {locked ? 'Index is Locked & Live' : 'Freeze the basket and start tracking'}
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-steel">
              {locked
                ? 'W₀ and P₀ are frozen, so every weekly close, chart and PNG graphic is reproducible from this launch state. Use Unlock / Clone as v1.1 when the next semi-annual rebalance is due.'
                : 'Lock & Launch freezes every Wᵢ,₀ and Pᵢ,₀. Scores, prices and weights become read-only so weekly tracking is fully auditable — you can still log and edit weekly closes freely.'}
            </p>
            {validation.length > 0 && !locked ? (
              <ul className="mt-3 space-y-1">
                {validation.slice(0, 3).map((issue) => (
                  <li key={issue} className="flex items-center gap-2 text-[10px] text-coral">
                    <span className="h-1 w-1 rounded-full bg-coral" />
                    {issue}
                  </li>
                ))}
              </ul>
            ) : null}
          </div>

          {locked ? (
            <Button
              size="lg"
              variant="secondary"
              icon={<Copy size={15} />}
              onClick={() => setCloneOpen(true)}
            >
              Unlock / Clone as v1.1
            </Button>
          ) : (
            <Button
              size="lg"
              variant="primary"
              icon={<Lock size={15} />}
              disabled={validation.length > 0}
              onClick={() => setLockOpen(true)}
            >
              Lock &amp; Launch Index
            </Button>
          )}
        </div>
      </Panel>

      {/* ── lock confirmation ────────────────────────────────────────── */}
      <Modal
        open={lockOpen}
        onClose={() => setLockOpen(false)}
        title="Lock & Launch this index?"
        width="max-w-xl"
        footer={
          <>
            <Button size="sm" variant="ghost" onClick={() => setLockOpen(false)}>
              Not yet
            </Button>
            <Button
              size="sm"
              variant="primary"
              icon={<Lock size={14} />}
              onClick={() => {
                dispatch({ type: 'lockIndex', id: activeIndex.id });
                setLockOpen(false);
              }}
            >
              Freeze W₀ and P₀
            </Button>
          </>
        }
      >
        <p className="leading-relaxed">
          These launch weights become permanent for{' '}
          <strong className="text-ink">{activeIndex.name}</strong>. Weekly closes can still be
          logged, edited and deleted, but scoring and launch prices will be read-only until you
          clone the index as a new version.
        </p>
        <div className="mt-4 space-y-1.5 rounded-xl border border-edge bg-inset/50 p-3">
          {activeIndex.constituents.map((c, i) => (
            <div key={c.id} className="flex items-center justify-between text-[11px]">
              <span className="num text-steel">{c.ticker || `row ${i + 1}`}</span>
              <span className="num font-semibold text-ink">
                {fmtWeight((info.liveWeights[i] ?? 0) * 100)}%
              </span>
            </div>
          ))}
          <div className="flex items-center justify-between border-t border-edge pt-1.5 text-[11px]">
            <span className="uppercase tracking-[0.13em] text-steel">Σ W₀</span>
            <span className="num font-semibold text-mint">
              {fmtWeight(info.liveWeights.reduce((a, b) => a + b, 0) * 100)}%
            </span>
          </div>
        </div>
      </Modal>

      {/* ── clone confirmation ──────────────────────────────────────── */}
      <Modal
        open={cloneOpen}
        onClose={() => setCloneOpen(false)}
        title="Unlock / Clone as v1.1?"
        width="max-w-xl"
        footer={
          <>
            <Button size="sm" variant="ghost" onClick={() => setCloneOpen(false)}>
              Cancel
            </Button>
            <Button
              size="sm"
              variant="primary"
              icon={<Copy size={14} />}
              onClick={() => {
                dispatch({ type: 'unlockClone', id: activeIndex.id });
                setCloneOpen(false);
              }}
            >
              Create editable clone
            </Button>
          </>
        }
      >
        <p className="leading-relaxed">
          This leaves <strong className="text-ink">{activeIndex.name}</strong> untouched and creates
          a new editable draft with a bumped version label, the same constituents and the same
          weekly history. Re-score it, then <strong className="text-ink">Lock &amp; Launch</strong>{' '}
          again to freeze fresh W₀ values for the next tracking period.
        </p>
      </Modal>
    </div>
  );
}

function Stat({
  label,
  value,
  sub,
  highlight = false,
}: {
  label: string;
  value: string;
  sub?: string;
  highlight?: boolean;
}) {
  return (
    <div
      className={`rounded-xl border px-4 py-3 ${
        highlight ? 'border-mint/25 bg-mint/[0.07]' : 'border-edge bg-inset/40'
      }`}
    >
      <div className="text-[8px] font-semibold uppercase tracking-[0.16em] text-steel">
        {label}
      </div>
      <div className="num mt-1.5 text-xl font-semibold text-ink">{value}</div>
      {sub ? <div className="mt-0.5 text-[9px] text-steel">{sub}</div> : null}
    </div>
  );
}