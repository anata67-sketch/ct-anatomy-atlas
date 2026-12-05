import { useEffect, useState } from 'react';
import { useStore, labelName } from '../../store';
import { useT } from '../../i18n';
import { viewer } from '../../viewer/engine';
import { ijkToWorld } from '../../data/geometry';
import { presentLabels, randomVoxel, shuffle } from './common';
import type { Vec3 } from '../../data/volumeTypes';

interface Question { id: number; voxel: Vec3; options: number[]; answer: number | null }

export default function QuizPanel() {
  const t = useT();
  const level = useStore((s) => s.level);
  const labels = useStore((s) => s.labels);
  const labelSet = useStore((s) => s.labelSet);
  const lang = useStore((s) => s.lang);
  const set = useStore((s) => s.set);
  const [system, setSystem] = useState('all');
  const [count, setCount] = useState(10);
  const [qs, setQs] = useState<Question[] | null>(null);
  const [cur, setCur] = useState(0);
  const [hint, setHint] = useState(false);
  const [review, setReview] = useState(false);

  // leave quiz → restore labels
  useEffect(() => () => useStore.getState().set({ hideLabelNames: false, overlayOn: true, hidden: {}, highlight: [], selected: null }), []);

  const show = (q: Question, reveal: boolean) => {
    if (!level) return;
    viewer.jumpTo(ijkToWorld(level.ct, q.voxel), { center: true });
    const st = useStore.getState();
    st.showOnly([q.id]);
    st.set({ overlayOn: reveal || hint, selected: reveal || hint ? q.id : null, highlight: [] });
  };

  useEffect(() => {
    if (qs && qs[cur] && !review) show(qs[cur], qs[cur].answer !== null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [qs, cur, hint, review]);

  const start = () => {
    if (!level) return;
    const pool = presentLabels(level, labels, system);
    if (pool.length < 2) return;
    const picks = shuffle(pool).slice(0, Math.min(count, pool.length));
    const questions = picks.map((l) => {
      const sameSys = pool.filter((x) => x.id !== l.id && x.system === l.system);
      const others = pool.filter((x) => x.id !== l.id && x.system !== l.system);
      const distract = [...shuffle(sameSys), ...shuffle(others)].slice(0, 3).map((x) => x.id);
      return { id: l.id, voxel: randomVoxel(level, l.id)!, options: shuffle([l.id, ...distract]), answer: null };
    });
    set({ hideLabelNames: true, selected: null });
    setQs(questions);
    setCur(0);
    setHint(false);
    setReview(false);
  };

  const answer = (opt: number) => {
    if (!qs) return;
    const q = qs[cur];
    if (q.answer !== null) return;
    const next = qs.map((x, i) => (i === cur ? { ...x, answer: opt } : x));
    setQs(next);
    const st = useStore.getState();
    st.set({ quizHistory: [...st.quizHistory, { labelId: q.id, answer: opt, correct: opt === q.id, at: Date.now() }] });
  };

  if (!qs) {
    const pool = level ? presentLabels(level, labels, system) : [];
    const hist = useStore.getState().quizHistory;
    const acc = hist.length ? Math.round((hist.filter((h) => h.correct).length / hist.length) * 100) : null;
    return (
      <div className="space-y-3">
        <h3 className="font-semibold text-zinc-100">{t('quiz')}</h3>
        <p className="text-sm text-zinc-400">{lang === 'th' ? 'ระบบจะซ่อนชื่อ แล้วชี้ตำแหน่งด้วยกากบาท ให้เลือกชื่อโครงสร้างที่ถูกต้อง' : 'Labels are hidden; the crosshair points at a structure – choose its name.'}</p>
        <label className="block text-xs text-zinc-400">{t('scope')}
          <select className="mt-1 w-full rounded border border-zinc-700 bg-zinc-900 px-2 py-1 text-sm text-zinc-200" value={system} onChange={(e) => setSystem(e.target.value)}>
            <option value="all">{t('all')}</option>
            {labelSet?.systems.map((s) => <option key={s.id} value={s.id}>{lang === 'th' ? s.th : s.en}</option>)}
          </select>
        </label>
        <label className="block text-xs text-zinc-400">{t('questions')}: {Math.min(count, pool.length)}
          <input type="range" min={5} max={30} value={count} className="w-full" onChange={(e) => setCount(Number(e.target.value))} />
        </label>
        <button className="btn-primary w-full" disabled={pool.length < 2} onClick={start}>{t('start')}</button>
        {acc !== null && <p className="text-xs text-zinc-500">{lang === 'th' ? `สถิติสะสม: ถูก ${acc}% จาก ${hist.length} ข้อ` : `All-time: ${acc}% of ${hist.length} answers correct`}</p>}
      </div>
    );
  }

  const done = qs.every((q) => q.answer !== null) && cur >= qs.length - 1 && qs[cur].answer !== null;
  const score = qs.filter((q) => q.answer === q.id).length;
  const wrong = qs.filter((q) => q.answer !== null && q.answer !== q.id);

  if (review || (done && cur === qs.length)) {
    return (
      <div className="space-y-2">
        <h3 className="font-semibold text-zinc-100">{t('review')}</h3>
        {wrong.length === 0 && <p className="text-sm text-emerald-400">🎉 100%</p>}
        <ul className="space-y-1">
          {wrong.map((q, i) => (
            <li key={i}>
              <button className="w-full rounded border border-zinc-800 p-2 text-left text-sm hover:bg-zinc-900" onClick={() => show(q, true)}>
                <div className="text-zinc-100">✓ {labelName(labels.get(q.id), lang)}</div>
                <div className="text-xs text-red-400">✗ {labelName(labels.get(q.answer!), lang)}</div>
              </button>
            </li>
          ))}
        </ul>
        <div className="flex gap-2 pt-2">
          <button className="btn-xs" onClick={() => setReview(false)}>← {t('prev')}</button>
          <button className="btn-primary" onClick={() => setQs(null)}>{t('restart')}</button>
        </div>
      </div>
    );
  }

  const q = qs[cur];
  const answered = q.answer !== null;
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-xs text-zinc-400">
        <span>{cur + 1}/{qs.length}</span>
        <span>{t('score')}: <b className="text-zinc-100">{score}</b></span>
      </div>
      <div className="h-1 overflow-hidden rounded bg-zinc-800"><div className="h-full bg-sky-500" style={{ width: `${((cur + (answered ? 1 : 0)) / qs.length) * 100}%` }} /></div>
      <h3 className="font-medium text-zinc-100">{t('whatIs')}</h3>
      <div className="grid gap-1.5">
        {q.options.map((o) => {
          const isRight = o === q.id;
          const chosen = q.answer === o;
          const cls = !answered ? 'border-zinc-700 hover:border-sky-600 hover:bg-zinc-900'
            : isRight ? 'border-emerald-600 bg-emerald-950/50 text-emerald-200'
              : chosen ? 'border-red-700 bg-red-950/40 text-red-200' : 'border-zinc-800 text-zinc-500';
          return (
            <button key={o} className={`rounded-md border px-3 py-2 text-left text-sm ${cls}`} onClick={() => answer(o)}>
              {labelName(labels.get(o), lang)}
              <span className="ml-2 text-xs opacity-60">{labels.get(o)?.name[lang === 'th' ? 'en' : 'th']}</span>
            </button>
          );
        })}
      </div>
      {answered && (
        <div className={`rounded-md p-2 text-sm ${q.answer === q.id ? 'bg-emerald-950/40 text-emerald-200' : 'bg-red-950/30 text-red-200'}`}>
          {q.answer === q.id ? t('correct') : `${t('wrong')} ${labelName(labels.get(q.id), lang)}`}
          <p className="mt-1 text-xs text-zinc-300">{labels.get(q.id)?.description[lang]}</p>
        </div>
      )}
      <div className="flex items-center justify-between">
        <button className={`btn-xs ${hint ? 'border-sky-600 text-sky-300' : ''}`} disabled={answered} onClick={() => setHint(!hint)}>💡 {lang === 'th' ? 'คำใบ้ (แสดงขอบเขต)' : 'Hint (outline)'}</button>
        {answered && (cur < qs.length - 1
          ? <button className="btn-primary" onClick={() => { setHint(false); setCur(cur + 1); }}>{t('next')} →</button>
          : <button className="btn-primary" onClick={() => setReview(true)}>{t('finished')} · {score}/{qs.length}</button>)}
      </div>
      <button className="text-xs text-zinc-500 underline" onClick={() => setQs(null)}>{t('restart')}</button>
    </div>
  );
}
