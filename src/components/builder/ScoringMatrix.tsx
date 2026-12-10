import { useMemo } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { createConstituent, useStudio } from '../../state/StudioContext';
import { RUBRIC_MAX, RUBRIC_ORDER, type Constituent, type RubricKey, type RubricScores } from '../../types';
import { fundamentalScore, thematicScore, totalScore } from '../../utils/indexMath';
import { weightInfo } from '../../utils/derive';
import { fmtWeight } from '../../utils/format';
import { Button } from '../ui/Button';
import { Panel, PanelHeader } from '../ui/Panel';
import { NumberInput, NumberStepper, TextInput } from '../ui/Inputs';

function ScoreBar({ scores }: { scores: RubricScores }) {
  const fund = fundamentalScore(scores);
  const theme = thematicScore(scores);
  return (
    <div className="w-[150px]">
      <div className="flex h-2 w-full overflow-hidden rounded-full bg-edge">
        <div
          className="bg-mint transition-all duration-200"
          style={{ width: `${(fund / 100) * 100}%` }}
          title={`Fundamental ${fund}/70`}
        />
        <div
          className="bg-mint/45 transition-all duration-200"
          style={{ width: `${(theme / 100) * 100}%` }}
          title={`Thematic ${theme}/30`}
        />
      </div>
      <div className="mt-1 flex items-center justify-between">
        <span className="num text-[8px] text-steel">
          <span className="text-mint">{fund}</span>/70 fundamental
        </span>
        <span className="num text-[8px] text-steel">
          <span className="text-mint/80">{theme}</span>/30 thematic
        </span>
      </div>
    </div>
  );
}

function ScoreCell({
  label,
  value,
  max,
  disabled,
  onChange,
}: {
  label: string;
  value: number;
  max: number;
  disabled: boolean;
  onChange: (v: number) => void;
}) {
  return (
    <div className="flex justify-center">
      <NumberStepper
        value={value}
        min={0}
        max={max}
        width={96}
        ariaLabel={`${label} score (0-${max})`}
        disabled={disabled}
        onChange={onChange}
      />
    </div>
  );
}

export function ScoringMatrix() {
  const { activeIndex, dispatch } = useStudio();
  const locked = activeIndex.status === 'LOCKED';
  const info = useMemo(() => weightInfo(activeIndex), [activeIndex]);

  const update = (c: Constituent, patch: Partial<Constituent>) =>
    dispatch({ type: 'updateConstituent', id: activeIndex.id, cid: c.id, patch });

  const updateScore = (c: Constituent, key: RubricKey, value: number) =>
    update(c, { scores: { ...c.scores, [key]: value } });

  return (
    <Panel padded={false}>
      <div className="px-6 pt-6">
        <PanelHeader
          title="Constituent Scoring Matrix"
          subtitle="70/30 hybrid rubric — EPS 25 · ROE 25 · Div 20 · Thematic 15 + 15 = 100 points"
          action={
            <Button
              size="sm"
              variant="secondary"
              icon={<Plus size={13} />}
              disabled={locked}
              onClick={() =>
                dispatch({
                  type: 'addConstituent',
                  id: activeIndex.id,
                  constituent: createConstituent(),
                })
              }
            >
              Add constituent
            </Button>
          }
        />
      </div>

      <div className="mt-5 overflow-x-auto">
        <table className="w-full min-w-[1632px] table-fixed border-collapse">
          <thead>
            <tr className="border-y border-edge bg-inset/40">
              <th className="w-10 px-3 py-3 text-left text-[9px] font-semibold uppercase tracking-[0.13em] text-steel">
                #
              </th>
              <th className="w-[110px] px-3 py-3 text-left text-[9px] font-semibold uppercase tracking-[0.13em] text-steel">
                Ticker
              </th>
              <th className="w-[190px] px-3 py-3 text-left text-[9px] font-semibold uppercase tracking-[0.13em] text-steel">
                Company Name
              </th>
              <th className="w-[130px] px-3 py-3 text-left text-[9px] font-semibold uppercase tracking-[0.13em] text-steel">
                Launch Price P₀ (PKR)
              </th>
              <th className="w-[120px] px-3 py-3 text-center text-[9px] font-semibold uppercase tracking-[0.13em] text-mint">
                EPS Growth
                <span className="block text-steel/70">0–25</span>
              </th>
              <th className="w-[120px] px-3 py-3 text-center text-[9px] font-semibold uppercase tracking-[0.13em] text-mint">
                ROE
                <span className="block text-steel/70">0–25</span>
              </th>
              <th className="w-[120px] px-3 py-3 text-center text-[9px] font-semibold uppercase tracking-[0.13em] text-mint">
                Div Yield
                <span className="block text-steel/70">0–20</span>
              </th>
              <th className="w-[120px] px-3 py-3 text-center text-[9px] font-semibold uppercase tracking-[0.13em] text-mint/80">
                {activeIndex.theme1Label}
                <span className="block text-steel/70">0–15</span>
              </th>
              <th className="w-[120px] px-3 py-3 text-center text-[9px] font-semibold uppercase tracking-[0.13em] text-mint/80">
                {activeIndex.theme2Label}
                <span className="block text-steel/70">0–15</span>
              </th>
              <th className="w-[180px] px-3 py-3 text-left text-[9px] font-semibold uppercase tracking-[0.13em] text-steel">
                Score Split
              </th>
              <th className="w-[92px] px-3 py-3 text-center text-[9px] font-semibold uppercase tracking-[0.13em] text-steel">
                Total / 100
              </th>
              <th className="w-[110px] px-3 py-3 text-right text-[9px] font-semibold uppercase tracking-[0.13em] text-steel">
                Raw Weight %
              </th>
              <th className="w-[132px] px-3 py-3 text-right text-[9px] font-semibold uppercase tracking-[0.13em] text-steel">
                Capped Weight %
              </th>
              <th className="w-12 px-3 py-3" />
            </tr>
          </thead>
          <tbody>
            {activeIndex.constituents.map((c, i) => {
              const total = totalScore(c.scores);
              const rawPct = (info.rawWeights[i] ?? 0) * 100;
              const cappedPct = (info.liveWeights[i] ?? 0) * 100;
              const changed = Math.abs(rawPct - cappedPct) > 0.005;
              return (
                <tr
                  key={c.id}
                  className="border-b border-edge/60 transition-colors last:border-0 hover:bg-white/[0.02]"
                >
                  <td className="num px-3 py-3 text-xs text-steel">{i + 1}</td>
                  <td className="px-3 py-3">
                    <TextInput
                      value={c.ticker}
                      mono
                      disabled={locked}
                      ariaLabel={`Ticker for row ${i + 1}`}
                      onChange={(v) => update(c, { ticker: v.toUpperCase().slice(0, 12) })}
                      placeholder="FFC"
                      className="h-9"
                    />
                  </td>
                  <td className="px-3 py-3">
                    <TextInput
                      value={c.company}
                      disabled={locked}
                      ariaLabel={`Company for row ${i + 1}`}
                      onChange={(v) => update(c, { company: v.slice(0, 48) })}
                      placeholder="Fauji Fertilizer Co."
                      className="h-9"
                    />
                  </td>
                  <td className="px-3 py-3">
                    <NumberInput
                      value={c.launchPrice}
                      disabled={locked}
                      min={0}
                      dp={2}
                      compact
                      ariaLabel={`Launch price for ${c.ticker || `row ${i + 1}`}`}
                      onChange={(v) => update(c, { launchPrice: v })}
                    />
                  </td>
                  {RUBRIC_ORDER.map((key) => (
                    <td key={key} className="px-3 py-3">
                      <ScoreCell
                        label={`${c.ticker || `row ${i + 1}`} ${key}`}
                        value={c.scores[key]}
                        max={RUBRIC_MAX[key]}
                        disabled={locked}
                        onChange={(v) => updateScore(c, key, v)}
                      />
                    </td>
                  ))}
                  <td className="px-3 py-3">
                    <ScoreBar scores={c.scores} />
                  </td>
                  <td className="px-3 py-3 text-center">
                    <span
                      className={`num inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs font-semibold ${
                        total >= 80
                          ? 'border-mint/30 bg-mint/10 text-mint'
                          : total >= 60
                            ? 'border-edge bg-inset text-ink'
                            : 'border-coral/25 bg-coral/[0.08] text-coral'
                      }`}
                    >
                      {total}
                      <span className="text-[9px] font-normal text-steel">/100</span>
                    </span>
                  </td>
                  <td className="num px-3 py-3 text-right text-[13px] text-steel">
                    {fmtWeight(rawPct)}%
                  </td>
                  <td className="px-3 py-3 text-right">
                    <span
                      className={`num text-[13px] font-semibold ${
                        info.capped[i] ? 'text-mint' : changed ? 'text-ink' : 'text-steel'
                      }`}
                    >
                      {fmtWeight(cappedPct)}%
                    </span>
                    {info.capped[i] ? (
                      <span className="num ml-1.5 rounded border border-mint/30 bg-mint/10 px-1 text-[8px] font-semibold text-mint">
                        CAPPED
                      </span>
                    ) : null}
                  </td>
                  <td className="px-3 py-3">
                    <button
                      type="button"
                      disabled={locked}
                      onClick={() => dispatch({ type: 'deleteConstituent', id: activeIndex.id, cid: c.id })}
                      aria-label={`Remove ${c.ticker || `row ${i + 1}`}`}
                      className="focus-ring rounded-lg p-2 text-steel transition-colors hover:bg-coral/10 hover:text-coral disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-steel"
                    >
                      <Trash2 size={14} />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {activeIndex.constituents.length === 0 ? (
        <div className="px-6 pb-6">
          <div className="rounded-xl border border-dashed border-edge px-6 py-10 text-center text-xs text-steel">
            No constituents yet. Add at least two names to build a meaningful basket.
          </div>
        </div>
      ) : null}
    </Panel>
  );
}