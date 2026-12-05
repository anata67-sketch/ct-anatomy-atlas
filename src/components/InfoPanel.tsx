import { useStore, labelName } from '../store';
import { useT } from '../i18n';
import { focusLabel } from './actions';

export default function InfoPanel() {
  const t = useT();
  const selected = useStore((s) => s.selected);
  const labels = useStore((s) => s.labels);
  const labelSet = useStore((s) => s.labelSet);
  const level = useStore((s) => s.level);
  const lang = useStore((s) => s.lang);
  const mode = useStore((s) => s.mode);
  const hideNames = useStore((s) => s.hideLabelNames);
  const highlight = useStore((s) => s.highlight);
  const set = useStore((s) => s.set);
  if (mode === 'quiz' || mode === 'flashcards' || hideNames) return null;

  const l = selected ? labels.get(selected) : undefined;
  const stat = selected ? level?.stats[selected] : undefined;
  const sys = l ? labelSet?.systems.find((s) => s.id === l.system) : undefined;
  const other = lang === 'th' ? 'en' : 'th';

  return (
    <div className="pointer-events-auto w-full rounded-lg border border-zinc-800 bg-zinc-950/90 p-3 text-sm shadow-xl backdrop-blur sm:w-80">
      {!l ? (
        <p className="text-zinc-400">{t('clickHint')}</p>
      ) : (
        <>
          <div className="flex items-start gap-2">
            <span className="mt-1 h-3 w-3 shrink-0 rounded-sm" style={{ background: l.color }} />
            <div className="flex-1">
              <div className="text-base font-semibold leading-tight text-zinc-50">{labelName(l, lang)}</div>
              <div className="text-xs text-zinc-400">{l.name[other]}</div>
            </div>
            <button className="text-zinc-500 hover:text-zinc-200" onClick={() => set({ selected: null, highlight: [] })} aria-label={t('close')}>✕</button>
          </div>
          <p className="mt-2 leading-snug text-zinc-300">{l.description[lang]}</p>
          <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-xs">
            <dt className="text-zinc-500">{t('system')}</dt>
            <dd className="text-zinc-300">{sys ? (lang === 'th' ? sys.th : sys.en) : l.system}</dd>
            <dt className="text-zinc-500">{t('volume')}</dt>
            <dd className="tabular-nums text-zinc-300">
              {stat ? `${stat.volumeMl >= 10 ? stat.volumeMl.toFixed(0) : stat.volumeMl.toFixed(1)} mL` : t('missingInCase')}
              {stat && level && isTruncated(stat, level.ct.dimensions) ? <span className="ml-1 text-amber-400/80">({lang === 'th' ? 'อยู่นอกขอบภาพบางส่วน' : 'partly outside scan'})</span> : null}
            </dd>
          </dl>
          <div className="mt-2 flex gap-2">
            {stat && <button className="btn-xs" onClick={() => focusLabel(l.id)}>{lang === 'th' ? 'ไปที่ตำแหน่ง' : 'Go to'}</button>}
            {highlight.length > 0 && <button className="btn-xs" onClick={() => set({ highlight: [] })}>{lang === 'th' ? 'เลิกไฮไลต์' : 'Clear highlight'}</button>}
          </div>
        </>
      )}
    </div>
  );
}

function isTruncated(s: { bboxMin: number[]; bboxMax: number[] }, dims: number[]) {
  return s.bboxMin[2] === 0 || s.bboxMax[2] === dims[2] - 1;
}
