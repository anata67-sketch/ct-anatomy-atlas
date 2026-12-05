import { useMemo, useState } from 'react';
import { useStore, labelName } from '../store';
import { useT } from '../i18n';
import { focusLabel, searchLabels } from './actions';

export default function SearchBox() {
  const t = useT();
  const labels = useStore((s) => s.labels);
  const level = useStore((s) => s.level);
  const lang = useStore((s) => s.lang);
  const hideNames = useStore((s) => s.hideLabelNames);
  const [q, setQ] = useState('');
  const [idx, setIdx] = useState(0);
  const results = useMemo(() => searchLabels(q, labels.values(), lang).slice(0, 12), [q, labels, lang]);

  const choose = (id: number) => {
    focusLabel(id);
    setQ('');
    (document.activeElement as HTMLElement | null)?.blur();
  };

  return (
    <div className="relative">
      <input
        id="atlas-search"
        type="search"
        value={q}
        disabled={hideNames}
        placeholder={t('search')}
        className="w-full rounded-md border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm outline-none placeholder:text-zinc-500 focus:border-sky-600"
        onChange={(e) => { setQ(e.target.value); setIdx(0); }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') { setIdx((i) => Math.min(results.length - 1, i + 1)); e.preventDefault(); }
          else if (e.key === 'ArrowUp') { setIdx((i) => Math.max(0, i - 1)); e.preventDefault(); }
          else if (e.key === 'Enter' && results[idx]) choose(results[idx].id);
          else if (e.key === 'Escape') { setQ(''); (e.target as HTMLInputElement).blur(); }
          e.stopPropagation();
        }}
      />
      {q && (
        <ul className="absolute z-30 mt-1 max-h-80 w-full overflow-y-auto rounded-md border border-zinc-700 bg-zinc-900 py-1 shadow-xl">
          {results.length === 0 && <li className="px-3 py-2 text-sm text-zinc-500">{t('noMatches')}</li>}
          {results.map((l, i) => {
            const present = !!level?.stats[l.id];
            return (
              <li key={l.id}>
                <button
                  className={`flex w-full items-center gap-2 px-3 py-1.5 text-left text-sm ${i === idx ? 'bg-sky-900/50' : 'hover:bg-zinc-800'}`}
                  onMouseEnter={() => setIdx(i)}
                  onClick={() => choose(l.id)}
                >
                  <span className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: l.color }} />
                  <span className={present ? 'text-zinc-100' : 'text-zinc-500'}>{labelName(l, lang)}</span>
                  <span className="ml-auto truncate text-xs text-zinc-500">{lang === 'th' ? l.name.en : l.name.th}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
