import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import {
  AlertTriangle,
  BarChart3,
  CalendarClock,
  Check,
  ChevronDown,
  Download,
  Film,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Upload,
  type LucideIcon,
} from 'lucide-react';
import { useStudio, createIndex } from '../../state/StudioContext';
import { exportStateFile, readStateFile } from '../../utils/storage';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Panel';
import type { WorkspaceTab } from '../../types';
import { BrandMark } from './BrandMark';

const TABS: { id: WorkspaceTab; label: string; hint: string; icon: LucideIcon }[] = [
  { id: 'dashboard', label: 'Dashboard', hint: 'Performance & attribution', icon: BarChart3 },
  { id: 'builder', label: 'Index Builder', hint: '70/30 weighting engine', icon: SlidersHorizontal },
  { id: 'logger', label: 'Weekly Logger', hint: 'Close snapshots', icon: CalendarClock },
  { id: 'studio', label: 'Creator Studio', hint: 'PNG graphic export', icon: Film },
];

type Notice = { tone: 'ok' | 'err'; text: string };

export function Sidebar({
  activeTab,
  onTabChange,
}: {
  activeTab: WorkspaceTab;
  onTabChange: (tab: WorkspaceTab) => void;
}) {
  const { state, dispatch, activeIndex, setActiveIndex } = useStudio();
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const switcherRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!switcherOpen) return;
    const onDown = (e: MouseEvent) => {
      if (switcherRef.current && !switcherRef.current.contains(e.target as Node)) {
        setSwitcherOpen(false);
      }
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [switcherOpen]);

  useEffect(() => {
    if (!notice) return;
    const t = window.setTimeout(() => setNotice(null), 6000);
    return () => window.clearTimeout(t);
  }, [notice]);

  async function handleImport(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const res = await readStateFile(file);
    if (res.ok) {
      dispatch({ type: 'replaceAll', state: res.state });
      setNotice({
        tone: 'ok',
        text: `Imported ${res.state.indexes.length} index${
          res.state.indexes.length === 1 ? '' : 'es'
        } from ${file.name}.`,
      });
    } else {
      setNotice({ tone: 'err', text: res.error });
    }
  }

  function handleExport() {
    const filename = exportStateFile(state);
    setNotice({ tone: 'ok', text: `Saved ${filename} to your Downloads folder.` });
  }

  return (
    <aside className="flex h-full w-60 shrink-0 flex-col border-r border-edge bg-panel">
      {/* brand */}
      <div className="flex items-center gap-3 px-5 pb-5 pt-6">
        <BrandMark size={38} />
        <div>
          <div className="text-[11px] font-bold uppercase leading-tight tracking-[0.18em] text-ink">
            The A2
            <br />
            Investor
          </div>
          <div className="mt-1 text-[8px] font-semibold uppercase tracking-[0.22em] text-mint">
            Index Studio
          </div>
        </div>
      </div>

      {/* active index switcher */}
      <div ref={switcherRef} className="relative px-4">
        <button
          type="button"
          onClick={() => setSwitcherOpen((v) => !v)}
          aria-haspopup="listbox"
          aria-expanded={switcherOpen}
          className="focus-ring w-full rounded-xl border border-edge bg-inset px-3 py-2.5 text-left transition-colors hover:border-[#313A4C]"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[8px] font-semibold uppercase tracking-[0.2em] text-steel">
                Active Index
              </div>
              <div className="mt-1 truncate text-xs font-semibold text-ink">
                {activeIndex.name}
              </div>
            </div>
            <ChevronDown
              size={14}
              className={`shrink-0 text-steel transition-transform duration-200 ${
                switcherOpen ? 'rotate-180' : ''
              }`}
            />
          </div>
          <div className="mt-2 flex items-center gap-1.5">
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                activeIndex.status === 'LOCKED' ? 'bg-mint' : 'bg-steel'
              }`}
            />
            <span className="num text-[9px] font-semibold uppercase tracking-[0.14em] text-steel">
              {activeIndex.versionLabel} ·{' '}
              {activeIndex.status === 'LOCKED' ? 'Locked & Live' : 'Draft'}
            </span>
          </div>
        </button>

        {switcherOpen ? (
          <div
            role="listbox"
            className="absolute left-4 right-4 top-full z-40 mt-2 overflow-hidden rounded-xl border border-edge bg-panel shadow-[0_18px_50px_rgba(0,0,0,0.55)]"
          >
            <div className="max-h-64 overflow-y-auto py-1">
              {state.indexes.map((index) => {
                const active = index.id === activeIndex.id;
                return (
                  <button
                    key={index.id}
                    type="button"
                    role="option"
                    aria-selected={active}
                    onClick={() => {
                      setActiveIndex(index.id);
                      setSwitcherOpen(false);
                    }}
                    className={`flex w-full items-start gap-2.5 px-3 py-2.5 text-left transition-colors ${
                      active ? 'bg-mint/10' : 'hover:bg-inset'
                    }`}
                  >
                    <span
                      className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${
                        index.status === 'LOCKED' ? 'bg-mint' : 'bg-steel'
                      }`}
                    />
                    <span className="min-w-0">
                      <span className="block truncate text-xs font-medium text-ink">
                        {index.name}
                      </span>
                      <span className="num block text-[9px] uppercase tracking-[0.12em] text-steel">
                        {index.snapshots.length} week{index.snapshots.length === 1 ? '' : 's'} ·{' '}
                        {index.constituents.length} names
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => {
                dispatch({ type: 'addIndex', index: createIndex() });
                setSwitcherOpen(false);
                onTabChange('builder');
              }}
              className="flex w-full items-center gap-2 border-t border-edge px-3 py-2.5 text-xs font-medium text-mint transition-colors hover:bg-mint/10"
            >
              <Plus size={13} /> New thematic index
            </button>
          </div>
        ) : null}
      </div>

      {/* workspace tabs */}
      <nav className="mt-6 flex-1 px-3">
        <div className="px-2 pb-2 text-[8px] font-semibold uppercase tracking-[0.22em] text-steel/70">
          Workspace
        </div>
        <ul className="space-y-1">
          {TABS.map((tab) => {
            const active = tab.id === activeTab;
            const Icon = tab.icon;
            return (
              <li key={tab.id}>
                <button
                  type="button"
                  onClick={() => onTabChange(tab.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`focus-ring group relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-all duration-150 ${
                    active
                      ? 'bg-mint/10 text-ink'
                      : 'text-steel hover:bg-white/[0.03] hover:text-ink'
                  }`}
                >
                  {active ? (
                    <span className="absolute left-0 top-1/2 h-6 w-[3px] -translate-y-1/2 rounded-r-full bg-mint shadow-[0_0_10px_rgba(0,230,118,0.8)]" />
                  ) : null}
                  <Icon
                    size={17}
                    className={active ? 'text-mint' : 'text-steel group-hover:text-ink'}
                  />
                  <span className="min-w-0">
                    <span className="block text-[13px] font-semibold leading-tight">
                      {tab.label}
                    </span>
                    <span className="block text-[9px] leading-tight text-steel/80">
                      {tab.hint}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* utilities */}
      <div className="space-y-2 border-t border-edge px-4 py-4">
        <div className="pb-1 text-[8px] font-semibold uppercase tracking-[0.22em] text-steel/70">
          Local Data
        </div>
        <Button
          size="sm"
          variant="secondary"
          full
          icon={<Download size={13} />}
          onClick={handleExport}
        >
          Export JSON
        </Button>
        <Button
          size="sm"
          variant="secondary"
          full
          icon={<Upload size={13} />}
          onClick={() => fileRef.current?.click()}
        >
          Import JSON
        </Button>
        <Button
          size="sm"
          variant="ghost"
          full
          icon={<RotateCcw size={13} />}
          onClick={() => setResetOpen(true)}
        >
          Reset Demo Data
        </Button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={handleImport}
        />

        {notice ? (
          <div
            className={`flex items-start gap-2 rounded-lg border px-2.5 py-2 text-[10px] leading-relaxed ${
              notice.tone === 'ok'
                ? 'border-mint/25 bg-mint/10 text-mint'
                : 'border-coral/25 bg-coral/10 text-coral'
            }`}
          >
            {notice.tone === 'ok' ? (
              <Check size={12} className="mt-0.5 shrink-0" />
            ) : (
              <AlertTriangle size={12} className="mt-0.5 shrink-0" />
            )}
            <span>{notice.text}</span>
          </div>
        ) : null}

        <p className="pt-1 text-[8px] leading-relaxed text-steel/60">
          100% local. No backend, no telemetry — everything lives in this browser.
        </p>
      </div>

      <Modal
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        title="Reset to demo data?"
        footer={
          <>
            <Button size="sm" variant="ghost" onClick={() => setResetOpen(false)}>
              Cancel
            </Button>
            <Button
              size="sm"
              variant="danger"
              onClick={() => {
                dispatch({ type: 'resetDemo' });
                setResetOpen(false);
                setNotice({ tone: 'ok', text: 'Studio reset to the Fauji Index demo dataset.' });
              }}
            >
              Reset everything
            </Button>
          </>
        }
      >
        This replaces every saved index, score and weekly snapshot with the
        pre-loaded <strong className="text-ink">Fauji Index (Pilot v1.0)</strong> demo
        dataset. Export a JSON backup first if you want to keep your work.
      </Modal>
    </aside>
  );
}