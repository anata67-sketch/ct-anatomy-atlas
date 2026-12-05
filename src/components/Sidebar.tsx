import { useMemo, useState } from 'react';
import { useStore, labelName } from '../store';
import { useT } from '../i18n';
import { focusLabel } from './actions';
import SearchBox from './SearchBox';

export default function Sidebar() {
  const t = useT();
  const labelSet = useStore((s) => s.labelSet);
  const labels = useStore((s) => s.labels);
  const level = useStore((s) => s.level);
  const hidden = useStore((s) => s.hidden);
  const selected = useStore((s) => s.selected);
  const lang = useStore((s) => s.lang);
  const overlayOn = useStore((s) => s.overlayOn);
  const opacity = useStore((s) => s.overlayOpacity);
  const hideNames = useStore((s) => s.hideLabelNames);
  const set = useStore((s) => s.set);
  const setHidden = useStore((s) => s.setHidden);
  const [onlyPresent, setOnlyPresent] = useState(true);
  const [open, setOpen] = useState<Record<string, boolean>>({});

  const groups = useMemo(() => {
    if (!labelSet) return [];
    return labelSet.systems
      .map((sys) => ({
        sys,
        items: labelSet.labels.filter((l) => l.system === sys.id && (!onlyPresent || !level || level.stats[l.id])),
      }))
      .filter((g) => g.items.length);
  }, [labelSet, level, onlyPresent]);

  if (!labelSet) return null;
  if (hideNames) {
    return (
      <div className="p-4 text-sm text-zinc-400">
        🙈 {t('hideNames')}
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col">
      <div className="space-y-2 border-b border-zinc-800 p-3">
        <SearchBox />
        <div className="flex items-center justify-between gap-2 text-xs">
          <label className="flex items-center gap-1.5">
            <input type="checkbox" checked={overlayOn} onChange={(e) => set({ overlayOn: e.target.checked })} />
            {t('overlay')} <kbd>O</kbd>
          </label>
          <label className="flex items-center gap-1.5 text-zinc-400">
            <input type="checkbox" checked={onlyPresent} onChange={(e) => setOnlyPresent(e.target.checked)} />
            {t('onlyPresent')}
          </label>
        </div>
        <label className="flex items-center gap-2 text-xs text-zinc-400">
          {t('opacity')}
          <input type="range" min={0} max={1} step={0.05} value={opacity} className="flex-1"
            onChange={(e) => set({ overlayOpacity: Number(e.target.value) })} />
          <span className="w-8 text-right tabular-nums">{Math.round(opacity * 100)}%</span>
        </label>
        <div className="flex gap-2 text-xs">
          <button className="btn-xs" onClick={() => set({ hidden: {}, highlight: [] })}>{t('showAll')}</button>
          <button className="btn-xs" onClick={() => setHidden([...labels.keys()], true)}>{t('hideAll')}</button>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto p-2 text-sm">
        {groups.map(({ sys, items }) => {
          const allHidden = items.every((l) => hidden[l.id]);
          const isOpen = open[sys.id] ?? false;
          return (
            <div key={sys.id} className="mb-1">
              <div className="flex items-center gap-1 rounded px-1 py-1 hover:bg-zinc-800/60">
                <button className="w-5 text-zinc-500" onClick={() => setOpen({ ...open, [sys.id]: !isOpen })} aria-label="toggle">
                  {isOpen ? '▾' : '▸'}
                </button>
                <input type="checkbox" checked={!allHidden} onChange={() => setHidden(items.map((l) => l.id), !allHidden)} />
                <button className="flex-1 text-left font-medium text-zinc-200" onClick={() => setOpen({ ...open, [sys.id]: !isOpen })}>
                  {lang === 'th' ? sys.th : sys.en}
                </button>
                <span className="text-[10px] text-zinc-500">{items.length}</span>
              </div>
              {isOpen && (
                <ul className="ml-6 border-l border-zinc-800 pl-1">
                  {items.map((l) => {
                    const present = !!level?.stats[l.id];
                    return (
                      <li key={l.id} className={`flex items-center gap-1.5 rounded px-1 py-0.5 ${selected === l.id ? 'bg-sky-900/40' : 'hover:bg-zinc-800/60'}`}>
                        <input type="checkbox" checked={!hidden[l.id]} onChange={() => setHidden([l.id], !hidden[l.id])} />
                        <span className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: l.color }} />
                        <button
                          className={`flex-1 truncate text-left text-[13px] ${present ? 'text-zinc-300' : 'text-zinc-600'}`}
                          title={present ? '' : t('missingInCase')}
                          onClick={() => focusLabel(l.id)}
                        >
                          {labelName(l, lang)}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
