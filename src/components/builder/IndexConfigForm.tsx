import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { useStudio } from '../../state/StudioContext';
import type { BenchmarkKey } from '../../types';
import { BENCHMARKS } from '../../types';
import { Button } from '../ui/Button';
import { FieldLabel, Modal, Panel, PanelHeader } from '../ui/Panel';
import { DateInput, NumberInput, SelectInput, TextInput } from '../ui/Inputs';

export function IndexConfigForm() {
  const { activeIndex, patchActiveIndex, dispatch, state } = useStudio();
  const locked = activeIndex.status === 'LOCKED';
  const [confirmDelete, setConfirmDelete] = useState(false);

  return (
    <Panel>
      <PanelHeader
        title="Index Configuration"
        subtitle="Identity, benchmark and thematic labels for this custom index"
        action={
          <Button
            size="sm"
            variant="danger"
            icon={<Trash2 size={13} />}
            onClick={() => setConfirmDelete(true)}
          >
            Delete index
          </Button>
        }
      />

      {locked ? (
        <div className="mt-4 rounded-xl border border-mint/25 bg-mint/[0.07] px-4 py-3 text-[11px] leading-relaxed text-mint">
          This index is <strong>Locked &amp; Live</strong> — W₀ and P₀ are frozen so weekly
          tracking is auditable. Use <strong>Unlock / Clone as v1.1</strong> below to start an
          editable rebalance.
        </div>
      ) : null}

      <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="lg:col-span-2">
          <FieldLabel hint={`${activeIndex.name.length}/80`}>Index Name</FieldLabel>
          <div className="mt-1.5">
            <TextInput
              value={activeIndex.name}
              disabled={locked}
              ariaLabel="Index name"
              onChange={(v) => patchActiveIndex({ name: v.slice(0, 80) })}
              placeholder="e.g. The Fauji Index (Pilot v1.0)"
            />
          </div>
        </div>

        <div className="lg:col-span-2">
          <FieldLabel hint="One line on why this basket exists">Short Thesis Subtitle</FieldLabel>
          <div className="mt-1.5">
            <TextInput
              value={activeIndex.subtitle}
              disabled={locked}
              ariaLabel="Thesis subtitle"
              onChange={(v) => patchActiveIndex({ subtitle: v.slice(0, 160) })}
              placeholder="Conglomerates with an everyday footprint…"
            />
          </div>
        </div>

        <div>
          <FieldLabel hint="t = 0">Launch Date</FieldLabel>
          <div className="mt-1.5">
            <DateInput
              value={activeIndex.launchDate}
              disabled={locked}
              ariaLabel="Launch date"
              onChange={(v) => patchActiveIndex({ launchDate: v })}
            />
          </div>
        </div>

        <div>
          <FieldLabel>Benchmark</FieldLabel>
          <div className="mt-1.5">
            <SelectInput
              value={activeIndex.benchmark}
              disabled={locked}
              ariaLabel="Benchmark"
              onChange={(v) => patchActiveIndex({ benchmark: v as BenchmarkKey })}
              options={[
                { value: 'KSE100TR', label: BENCHMARKS.KSE100TR.label },
                { value: 'KMI30', label: BENCHMARKS.KMI30.label },
              ]}
            />
          </div>
        </div>

        <div>
          <FieldLabel hint="B₀ — normalizes to 1,000.00 pts">Benchmark Launch Value</FieldLabel>
          <div className="mt-1.5">
            <NumberInput
              value={activeIndex.benchmarkLaunch}
              disabled={locked}
              min={0}
              dp={2}
              ariaLabel="Benchmark launch value"
              onChange={(v) => patchActiveIndex({ benchmarkLaunch: v })}
            />
          </div>
        </div>

        <div>
          <FieldLabel hint="0–15 pts">Custom Label · Thematic Metric 1</FieldLabel>
          <div className="mt-1.5">
            <TextInput
              value={activeIndex.theme1Label}
              disabled={locked}
              ariaLabel="Thematic metric 1 label"
              onChange={(v) => patchActiveIndex({ theme1Label: v.slice(0, 32) })}
              placeholder="Sector Dominance"
            />
          </div>
        </div>

        <div>
          <FieldLabel hint="0–15 pts">Custom Label · Thematic Metric 2</FieldLabel>
          <div className="mt-1.5">
            <TextInput
              value={activeIndex.theme2Label}
              disabled={locked}
              ariaLabel="Thematic metric 2 label"
              onChange={(v) => patchActiveIndex({ theme2Label: v.slice(0, 32) })}
              placeholder="Everyday Footprint"
            />
          </div>
        </div>

        <div>
          <FieldLabel hint="Bumped by Unlock / Clone">Version Label</FieldLabel>
          <div className="mt-1.5">
            <TextInput
              value={activeIndex.versionLabel}
              disabled={locked}
              mono
              ariaLabel="Version label"
              onChange={(v) => patchActiveIndex({ versionLabel: v.slice(0, 12) })}
              placeholder="v1.0"
            />
          </div>
        </div>
      </div>

      <Modal
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        title={`Delete "${activeIndex.name}"?`}
        footer={
          <>
            <Button size="sm" variant="ghost" onClick={() => setConfirmDelete(false)}>
              Cancel
            </Button>
            <Button
              size="sm"
              variant="danger"
              onClick={() => {
                dispatch({ type: 'deleteIndex', id: activeIndex.id });
                setConfirmDelete(false);
              }}
            >
              Delete permanently
            </Button>
          </>
        }
      >
        This removes the index, its {activeIndex.constituents.length} constituents and{' '}
        {activeIndex.snapshots.length} weekly snapshots from local storage
        {state.indexes.length === 1 ? ' — a fresh empty draft will be created in its place' : ''}.
        Export a JSON backup first if you want to keep it.
      </Modal>
    </Panel>
  );
}