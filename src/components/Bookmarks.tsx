import { useStore, labelName } from '../store';
import { useT } from '../i18n';
import { viewer } from '../viewer/engine';
import { copyText, shareUrl } from './actions';

export function addCurrentBookmark() {
  const st = useStore.getState();
  if (!st.crosshair || !st.caseManifest) return;
  const l = st.selected ? st.labels.get(st.selected) : undefined;
  st.addBookmark({
    id: Math.random().toString(36).slice(2, 10),
    caseId: st.caseManifest.id,
    point: st.crosshair,
    ww: st.ww,
    wl: st.wl,
    label: st.selected,
    note: '',
    title: l ? labelName(l, st.lang) : `${st.caseManifest.title[st.lang]} · ${new Date().toLocaleTimeString()}`,
    created: Date.now(),
  });
  st.notify(st.lang === 'th' ? 'บันทึกบุ๊กมาร์กแล้ว' : 'Bookmark saved');
}

export default function Bookmarks() {
  const t = useT();
  const bookmarks = useStore((s) => s.bookmarks);
  const caseId = useStore((s) => s.caseManifest?.id);
  const update = useStore((s) => s.updateBookmark);
  const remove = useStore((s) => s.removeBookmark);
  const notify = useStore((s) => s.notify);
  const list = bookmarks.filter((b) => b.caseId === caseId);

  const open = (id: string) => {
    const b = bookmarks.find((x) => x.id === id);
    if (!b) return;
    useStore.getState().set({ ww: b.ww, wl: b.wl, presetId: null, selected: b.label, highlight: b.label ? [b.label] : [] });
    viewer.jumpTo(b.point, { center: true });
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="font-medium text-zinc-100">{t('bookmarks')}</span>
        <button className="btn-xs" onClick={addCurrentBookmark}>＋ {t('addBookmark')} <kbd>B</kbd></button>
      </div>
      {list.length === 0 && <p className="text-xs text-zinc-500">{t('noBookmarks')}</p>}
      <ul className="max-h-80 space-y-2 overflow-y-auto">
        {list.map((b) => (
          <li key={b.id} className="rounded-md border border-zinc-800 p-2">
            <input className="w-full bg-transparent text-sm font-medium text-zinc-100 outline-none" value={b.title} onChange={(e) => update(b.id, { title: e.target.value })} />
            <textarea
              className="mt-1 w-full resize-none rounded bg-zinc-950 p-1 text-xs text-zinc-300 outline-none"
              rows={2}
              placeholder={t('note')}
              value={b.note}
              onKeyDown={(e) => e.stopPropagation()}
              onChange={(e) => update(b.id, { note: e.target.value })}
            />
            <div className="mt-1 flex gap-1">
              <button className="btn-xs" onClick={() => open(b.id)}>{t('open')}</button>
              <button className="btn-xs" onClick={async () => { open(b.id); await copyText(shareUrl()); notify(t('copied')); }}>🔗</button>
              <button className="btn-xs ml-auto text-red-300" onClick={() => remove(b.id)}>{t('delete')}</button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
