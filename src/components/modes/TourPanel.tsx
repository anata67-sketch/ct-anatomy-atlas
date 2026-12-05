import { useEffect, useState } from 'react';
import { useStore } from '../../store';
import { useT } from '../../i18n';
import { viewer } from '../../viewer/engine';
import { applyPreset } from '../actions';
import type { TourDef } from '../../data/catalog';

export default function TourPanel() {
  const t = useT();
  const tours = useStore((s) => s.tours);
  const lang = useStore((s) => s.lang);
  const [tour, setTour] = useState<TourDef | null>(null);
  const [step, setStep] = useState(0);
  const labels = useStore((s) => s.labels);
  const level = useStore((s) => s.level);

  const keyToId = (k: string) => [...labels.values()].find((l) => l.key === k)?.id;

  useEffect(() => {
    if (!tour || !level) return;
    const s = tour.steps[step];
    const st = useStore.getState();
    const ids = (keys?: string[]) => (keys ?? []).map(keyToId).filter((x): x is number => !!x);
    if (s.window) applyPreset(s.window);
    st.showOnly(s.show ? ids(s.show) : null);
    const hl = ids(s.highlight);
    st.set({ highlight: hl, selected: hl[0] ?? null, overlayOn: true });
    if (s.view && st.layout === '1x1') st.set({ mainView: s.view });
    const f = s.focus ? keyToId(s.focus) : undefined;
    if (f) viewer.jumpToLabel(f);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tour, step, level]);

  useEffect(() => () => { useStore.getState().set({ highlight: [], hidden: {} }); }, []);

  if (!tour) {
    return (
      <div>
        <h3 className="mb-2 font-semibold text-zinc-100">{t('tours')}</h3>
        {tours.length === 0 && <p className="text-sm text-zinc-500">—</p>}
        <ul className="space-y-2">
          {tours.map((tr) => {
            const missing = tr.steps.filter((s) => s.focus && !level?.stats[keyToId(s.focus) ?? -1]).length;
            return (
              <li key={tr.id}>
                <button className="w-full rounded-lg border border-zinc-800 p-3 text-left hover:border-sky-700 hover:bg-zinc-900" onClick={() => { setTour(tr); setStep(0); }}>
                  <div className="font-medium text-zinc-100">{tr.title[lang]}</div>
                  <div className="mt-0.5 text-xs text-zinc-400">{tr.summary[lang]}</div>
                  <div className="mt-1 text-[11px] text-zinc-500">{tr.steps.length} {lang === 'th' ? 'ขั้น' : 'steps'}{missing ? ` · ${missing} ${t('missingInCase')}` : ''}</div>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    );
  }

  const s = tour.steps[step];
  const focusMissing = s.focus && !level?.stats[keyToId(s.focus) ?? -1];
  return (
    <div>
      <button className="mb-2 text-xs text-zinc-400 hover:text-zinc-200" onClick={() => setTour(null)}>← {t('tours')}</button>
      <h3 className="font-semibold text-zinc-100">{tour.title[lang]}</h3>
      <div className="mt-1 flex gap-1">
        {tour.steps.map((_, i) => (
          <button key={i} className={`h-1.5 flex-1 rounded ${i <= step ? 'bg-sky-500' : 'bg-zinc-700'}`} onClick={() => setStep(i)} aria-label={`${t('step')} ${i + 1}`} />
        ))}
      </div>
      <div className="mt-3 text-xs text-zinc-500">{t('step')} {step + 1}/{tour.steps.length}</div>
      <h4 className="mt-0.5 text-base font-medium text-sky-200">{s.title[lang]}</h4>
      <p className="mt-1 text-sm leading-relaxed text-zinc-300">{s.text[lang]}</p>
      {focusMissing && <p className="mt-2 text-xs text-amber-400">{t('missingInCase')}</p>}
      {s.highlight && (
        <div className="mt-2 flex flex-wrap gap-1">
          {s.highlight.map((k) => {
            const l = [...labels.values()].find((x) => x.key === k);
            if (!l) return null;
            return (
              <button key={k} className="flex items-center gap-1 rounded-full border border-zinc-700 px-2 py-0.5 text-xs hover:bg-zinc-800" onClick={() => { useStore.getState().set({ selected: l.id }); viewer.jumpToLabel(l.id); }}>
                <span className="h-2 w-2 rounded-full" style={{ background: l.color }} />{l.name[lang]}
              </button>
            );
          })}
        </div>
      )}
      <div className="mt-4 flex justify-between">
        <button className="btn-xs" disabled={step === 0} onClick={() => setStep(step - 1)}>← {t('prev')}</button>
        {step < tour.steps.length - 1
          ? <button className="btn-primary" onClick={() => setStep(step + 1)}>{t('next')} →</button>
          : <button className="btn-primary" onClick={() => setTour(null)}>✓</button>}
      </div>
    </div>
  );
}
