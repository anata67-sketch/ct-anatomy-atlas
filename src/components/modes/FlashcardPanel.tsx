import { useEffect, useMemo, useRef, useState } from 'react';
import { useStore, labelName } from '../../store';
import { useT } from '../../i18n';
import { renderAxial, voxelKToAxial } from '../../viewer/sliceRender';
import { presentLabels, shuffle } from './common';
import { focusLabel } from '../actions';
import { WINDOW_PRESETS } from '../../viewer/presets';

export default function FlashcardPanel() {
  const t = useT();
  const level = useStore((s) => s.level);
  const labels = useStore((s) => s.labels);
  const labelSet = useStore((s) => s.labelSet);
  const lang = useStore((s) => s.lang);
  const [system, setSystem] = useState('all');
  const [deck, setDeck] = useState<number[]>([]);
  const [known, setKnown] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const holder = useRef<HTMLDivElement>(null);

  const pool = useMemo(() => (level ? presentLabels(level, labels, system, 60) : []), [level, labels, system]);
  useEffect(() => { setDeck(shuffle(pool.map((l) => l.id))); setKnown(0); setFlipped(false); }, [pool]);

  const id = deck[0];
  useEffect(() => {
    if (!level || !id || !holder.current) return;
    const s = level.stats[id];
    const l = labels.get(id)!;
    // pick a window that suits the structure
    const w = WINDOW_PRESETS.find((p) => p.id === (l.system === 'respiratory' ? 'lung' : l.system === 'skeletal' ? 'bone' : 'soft'))!;
    const img = renderAxial(level, voxelKToAxial(level, s.bestSlice), { ww: w.ww, wl: w.wl, labels, overlay: 'outline', only: [id], targetPx: 520 });
    img.canvas.className = 'w-full h-auto rounded-md';
    holder.current.replaceChildren(img.canvas);
  }, [level, id, labels]);

  const next = (knewIt: boolean) => {
    setFlipped(false);
    if (knewIt) { setDeck(deck.slice(1)); setKnown(known + 1); }
    else setDeck([...deck.slice(1, 4), deck[0], ...deck.slice(4)]);
  };

  const l = id ? labels.get(id) : undefined;
  const stat = id ? level?.stats[id] : undefined;
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-zinc-100">{t('flashcards')}</h3>
        <select className="rounded border border-zinc-700 bg-zinc-900 px-2 py-1 text-xs" value={system} onChange={(e) => setSystem(e.target.value)}>
          <option value="all">{t('all')}</option>
          {labelSet?.systems.map((s) => <option key={s.id} value={s.id}>{lang === 'th' ? s.th : s.en}</option>)}
        </select>
      </div>
      <div className="text-xs text-zinc-500">{deck.length} {t('remaining')} · ✓ {known}</div>
      {!l ? (
        <div className="space-y-2 text-center">
          <p className="text-emerald-400">🎉 {lang === 'th' ? 'ครบทุกใบแล้ว' : 'Deck complete'}</p>
          <button className="btn-primary" onClick={() => { setDeck(shuffle(pool.map((x) => x.id))); setKnown(0); }}>{t('restart')}</button>
        </div>
      ) : (
        <>
          <button className="block w-full text-left" style={{ perspective: 1000 }} onClick={() => setFlipped(!flipped)} aria-label={t('flip')}>
            <div className="relative rounded-xl border border-zinc-700 bg-black p-2 transition-transform duration-500" style={{ transformStyle: 'preserve-3d', transform: flipped ? 'rotateY(180deg)' : 'none' }}>
              <div style={{ backfaceVisibility: 'hidden' }}>
                <div ref={holder} />
                <p className="mt-1 text-center text-xs text-zinc-500">{lang === 'th' ? 'โครงสร้างที่มีเส้นขอบคืออะไร? แตะเพื่อพลิก' : 'Name the outlined structure – tap to flip'}</p>
              </div>
              <div className="absolute inset-0 flex flex-col justify-center rounded-xl bg-zinc-900 p-4" style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}>
                <div className="flex items-center gap-2"><span className="h-3 w-3 rounded-sm" style={{ background: l.color }} /><span className="text-lg font-semibold text-zinc-50">{labelName(l, lang)}</span></div>
                <div className="text-sm text-zinc-400">{l.name[lang === 'th' ? 'en' : 'th']}</div>
                <p className="mt-2 text-sm leading-relaxed text-zinc-300">{l.description[lang]}</p>
                {stat && <p className="mt-2 text-xs text-zinc-500">{t('volume')}: {stat.volumeMl.toFixed(stat.volumeMl > 10 ? 0 : 1)} mL</p>}
              </div>
            </div>
          </button>
          <div className="grid grid-cols-2 gap-2">
            <button className="rounded-md border border-amber-700 px-3 py-2 text-sm text-amber-200 hover:bg-amber-950/40" onClick={() => next(false)}>↻ {t('dontKnow')}</button>
            <button className="rounded-md border border-emerald-700 px-3 py-2 text-sm text-emerald-200 hover:bg-emerald-950/40" onClick={() => next(true)}>✓ {t('know')}</button>
          </div>
          {flipped && <button className="btn-xs" onClick={() => focusLabel(l.id)}>{t('showInViewer')}</button>}
        </>
      )}
    </div>
  );
}
