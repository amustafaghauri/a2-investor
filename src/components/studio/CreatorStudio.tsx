import { useEffect, useMemo, useRef, useState } from 'react';
import { toPng } from 'html-to-image';
import { Check, Download, Image as ImageIcon, Loader2, MonitorPlay, Smartphone } from 'lucide-react';
import { useStudio } from '../../state/StudioContext';
import { fmtDate } from '../../utils/format';
import { Button } from '../ui/Button';
import { Badge, EmptyState, Panel, PanelHeader } from '../ui/Panel';
import { SelectInput, TextInput, Toggle } from '../ui/Inputs';
import { CARD_SIZES, GraphicCard, type GraphicOptions, type GraphicRatio } from './GraphicCard';

function slugify(value: string): string {
  return (
    value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')
      .slice(0, 48) || 'index'
  );
}

export function CreatorStudio() {
  const { activeIndex } = useStudio();
  const weekCount = activeIndex.snapshots.length;

  const [ratio, setRatio] = useState<GraphicRatio>('16:9');
  const [week, setWeek] = useState(weekCount || 1);
  const [options, setOptions] = useState<GraphicOptions>({
    showBenchmark: true,
    showCallouts: true,
    showHeadline: true,
    headline: '',
  });
  const [exporting, setExporting] = useState(false);
  const [status, setStatus] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null);
  const [scale, setScale] = useState(0.5);

  const cardRef = useRef<HTMLDivElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);

  const size = CARD_SIZES[ratio];
  const safeWeek = Math.min(Math.max(week, 1), Math.max(weekCount, 1));

  useEffect(() => {
    setWeek(weekCount || 1);
  }, [weekCount, activeIndex.id]);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const apply = (width: number) => setScale(Math.min(1, Math.max(0.1, width / size.width)));
    apply(el.getBoundingClientRect().width);
    const ro = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (entry) apply(entry.contentRect.width);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [size.width]);

  useEffect(() => {
    if (!status) return;
    const t = window.setTimeout(() => setStatus(null), 8000);
    return () => window.clearTimeout(t);
  }, [status]);

  const weekOptions = useMemo(
    () =>
      activeIndex.snapshots.map((s, i) => ({
        value: String(i + 1),
        label: `Week ${i + 1} — ${fmtDate(s.weekEnding)}`,
      })),
    [activeIndex.snapshots],
  );

  async function handleDownload() {
    const node = cardRef.current;
    if (!node) return;
    setExporting(true);
    setStatus(null);
    try {
      const dataUrl = await toPng(node, {
        pixelRatio: 2,
        backgroundColor: '#090B0E',
        width: size.width,
        height: size.height,
        cacheBust: true,
      });
      const filename = `a2-investor-${slugify(activeIndex.name)}-week-${safeWeek}-${ratio.replace(':', '-')}.png`;
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setStatus({ tone: 'ok', text: `Downloaded ${filename} to your Downloads folder.` });
    } catch {
      setStatus({
        tone: 'err',
        text: 'The PNG could not be rendered. Try again, or reload the studio.',
      });
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-[340px_minmax(0,1fr)]">
      {/* ── controls ─────────────────────────────────────────────────── */}
      <div className="space-y-5">
        <Panel>
          <PanelHeader
            title="Card Customization"
            subtitle="Pick the format, the week and what appears on the card"
          />

          <div className="mt-5 space-y-5">
            <div>
              <div className="text-[9px] font-semibold uppercase tracking-[0.14em] text-steel">
                Aspect Ratio
              </div>
              <div className="mt-2 space-y-2">
                {(
                  [
                    { id: '16:9' as GraphicRatio, icon: MonitorPlay, size: CARD_SIZES['16:9'] },
                    { id: '9:16' as GraphicRatio, icon: Smartphone, size: CARD_SIZES['9:16'] },
                  ]
                ).map((item) => {
                  const active = ratio === item.id;
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setRatio(item.id)}
                      className={`focus-ring flex w-full items-center gap-3 rounded-xl border px-3.5 py-3 text-left transition-all ${
                        active
                          ? 'border-mint/40 bg-mint/[0.08]'
                          : 'border-edge bg-inset/40 hover:border-[#313A4C]'
                      }`}
                    >
                      <Icon size={17} className={active ? 'text-mint' : 'text-steel'} />
                      <span className="min-w-0 flex-1">
                        <span className="block text-xs font-semibold text-ink">
                          {item.id} {item.size.label}
                        </span>
                        <span className="num block text-[9px] text-steel">
                          {item.size.sub} · {item.size.pixels}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="text-[9px] font-semibold uppercase tracking-[0.14em] text-steel">
                Week Selector
              </div>
              <div className="mt-1.5">
                <SelectInput
                  value={String(safeWeek)}
                  ariaLabel="Week to feature"
                  onChange={(v) => setWeek(Number(v))}
                  options={
                    weekOptions.length > 0
                      ? weekOptions
                      : [{ value: '1', label: 'Week 1 — no closes logged yet' }]
                  }
                />
              </div>
            </div>

            <div>
              <div className="text-[9px] font-semibold uppercase tracking-[0.14em] text-steel">
                Card Elements
              </div>
              <div className="mt-3 space-y-3.5">
                <Toggle
                  checked={options.showBenchmark}
                  onChange={(v) => setOptions({ ...options, showBenchmark: v })}
                  label="Benchmark line"
                  hint={`Show the normalized ${activeIndex.benchmark === 'KMI30' ? 'KMI-30' : 'KSE-100TR'} series`}
                />
                <Toggle
                  checked={options.showCallouts}
                  onChange={(v) => setOptions({ ...options, showCallouts: v })}
                  label="Top winner / top loser callouts"
                  hint="Weekly attribution chips from the selected week"
                />
                <Toggle
                  checked={options.showHeadline}
                  onChange={(v) => setOptions({ ...options, showHeadline: v })}
                  label="Custom episode headline"
                  hint="Overrides the thesis subtitle on the card"
                />
              </div>
            </div>

            {options.showHeadline ? (
              <div>
                <div className="text-[9px] font-semibold uppercase tracking-[0.14em] text-steel">
                  Episode Headline
                </div>
                <div className="mt-1.5">
                  <TextInput
                    value={options.headline}
                    ariaLabel="Episode headline"
                    onChange={(v) => setOptions({ ...options, headline: v.slice(0, 90) })}
                    placeholder="MARI powers the basket higher"
                  />
                </div>
                <p className="mt-1.5 text-[9px] text-steel">
                  Leave blank to fall back to the index thesis subtitle.
                </p>
              </div>
            ) : null}
          </div>
        </Panel>

        <Panel>
          <PanelHeader title="Export" subtitle="High-resolution PNG for your edit timeline" />
          <div className="mt-4 space-y-3">
            <div className="rounded-xl border border-edge bg-inset/40 px-4 py-3">
              <div className="flex items-center justify-between text-[10px]">
                <span className="uppercase tracking-[0.13em] text-steel">Card size</span>
                <span className="num text-ink">{size.pixels}</span>
              </div>
              <div className="mt-2 flex items-center justify-between text-[10px]">
                <span className="uppercase tracking-[0.13em] text-steel">Capture</span>
                <span className="num text-ink">
                  2× pixel ratio →{' '}
                  {size.width * 2} × {size.height * 2}
                </span>
              </div>
              <div className="mt-2 flex items-center justify-between text-[10px]">
                <span className="uppercase tracking-[0.13em] text-steel">Format</span>
                <span className="num text-ink">PNG · sRGB · transparent-safe</span>
              </div>
            </div>

            <Button
              variant="primary"
              size="lg"
              full
              disabled={exporting || weekCount === 0}
              icon={
                exporting ? (
                  <Loader2 size={15} className="animate-spin" />
                ) : (
                  <Download size={15} />
                )
              }
              onClick={handleDownload}
            >
              {exporting ? 'Rendering PNG…' : 'Download High-Res PNG'}
            </Button>

            {status ? (
              <div
                className={`flex items-start gap-2 rounded-lg border px-3 py-2.5 text-[10px] leading-relaxed ${
                  status.tone === 'ok'
                    ? 'border-mint/25 bg-mint/10 text-mint'
                    : 'border-coral/25 bg-coral/10 text-coral'
                }`}
              >
                {status.tone === 'ok' ? (
                  <Check size={12} className="mt-0.5 shrink-0" />
                ) : (
                  <ImageIcon size={12} className="mt-0.5 shrink-0" />
                )}
                <span>{status.text}</span>
              </div>
            ) : null}
          </div>
        </Panel>
      </div>

      {/* ── preview ──────────────────────────────────────────────────── */}
      <Panel padded={false}>
        <div className="flex items-center justify-between gap-4 px-6 py-5">
          <div>
            <h2 className="text-[15px] font-semibold tracking-[-0.02em] text-ink">
              Live Graphic Preview
            </h2>
            <p className="mt-1 text-xs text-steel">
              Week {safeWeek} ·{' '}
              {activeIndex.snapshots[safeWeek - 1]
                ? fmtDate(activeIndex.snapshots[safeWeek - 1].weekEnding)
                : 'no close logged'}{' '}
              · rendered exactly as it will be captured
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Badge tone="mint">{size.pixels}</Badge>
            <Badge tone="neutral">2× capture</Badge>
          </div>
        </div>

        <div className="px-6 pb-6">
          {weekCount === 0 ? (
            <EmptyState
              title="Nothing to feature yet"
              body="Log at least one weekly close in the Weekly Logger — the graphic populates from the selected week's index level, benchmark and attribution."
            />
          ) : (
            <div
              ref={wrapRef}
              className="relative w-full overflow-hidden rounded-2xl border border-edge bg-canvas"
            >
              <div
                style={{
                  width: size.width * scale,
                  height: size.height * scale,
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    width: size.width,
                    height: size.height,
                    transform: `scale(${scale})`,
                    transformOrigin: 'top left',
                  }}
                >
                  <GraphicCard
                    cardRef={cardRef}
                    index={activeIndex}
                    week={safeWeek}
                    ratio={ratio}
                    options={options}
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      </Panel>
    </div>
  );
}