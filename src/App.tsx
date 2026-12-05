import { useEffect, useRef, useState } from 'react';
import { useStore, type Mode } from './store';
import { useT } from './i18n';
import { bootCatalog, openCase } from './data/loader';
import ViewerGrid from './components/ViewerGrid';
import Toolbar from './components/Toolbar';
import Sidebar from './components/Sidebar';
import InfoPanel from './components/InfoPanel';
import ModePanel from './components/ModePanel';
import Bookmarks from './components/Bookmarks';
import HelpDialog from './components/HelpDialog';
import LocalOpen from './components/LocalOpen';
import Popover from './components/Popover';
import { useShortcuts } from './components/useShortcuts';
import { parseHash } from './components/actions';
import { viewer } from './viewer/engine';
import type { Vec3 } from './data/volumeTypes';

const MODES: Mode[] = ['explore', 'tour', 'quiz', 'flashcards', 'compare'];

export default function App() {
  const t = useT();
  const lang = useStore((s) => s.lang);
  const set = useStore((s) => s.set);
  const catalog = useStore((s) => s.catalog);
  const dataset = useStore((s) => s.dataset);
  const caseManifest = useStore((s) => s.caseManifest);
  const loading = useStore((s) => s.loading);
  const error = useStore((s) => s.error);
  const mode = useStore((s) => s.mode);
  const sidebarOpen = useStore((s) => s.sidebarOpen);
  const disclaimerAccepted = useStore((s) => s.disclaimerAccepted);
  const toast = useStore((s) => s.toast);
  const booted = useRef(false);
  useShortcuts();

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    if (booted.current) return;
    booted.current = true;
    void (async () => {
      const cat = await bootCatalog();
      if (!cat) return;
      const h = parseHash();
      const ds = cat.datasets.find((d) => d.id === h.d) ?? cat.datasets[0];
      if (!ds) return;
      if (h.w) {
        const [ww, wl] = h.w.split(',').map(Number);
        if (isFinite(ww) && isFinite(wl)) set({ ww, wl, presetId: null });
      }
      if (h.ly === '1x1' || h.ly === '2x2' || h.ly === '1x3') set({ layout: h.ly });
      if (h.v === 'axial' || h.v === 'coronal' || h.v === 'sagittal' || h.v === '3d') set({ mainView: h.v });
      await openCase(ds.id, h.c || ds.cases[0]?.id);
      if (h.p) {
        const p = h.p.split(',').map(Number);
        if (p.length === 3 && p.every(isFinite)) viewer.jumpTo(p as Vec3, { center: true });
      }
      if (h.s) set({ selected: Number(h.s), highlight: [Number(h.s)] });
    })();
  }, [set]);

  const cases = catalog?.datasets.flatMap((d) => d.cases.map((c) => ({ ds: d.id, ...c }))) ?? [];

  return (
    <div className="flex h-dvh flex-col bg-black text-zinc-200">
      {/* top bar */}
      <header className="flex flex-wrap items-center gap-2 border-b border-zinc-800 bg-zinc-950 px-2 py-1.5">
        <button className="tb-btn" aria-label="menu" title={t('structures')} onClick={() => set({ sidebarOpen: !sidebarOpen })}>☰</button>
        <div className="flex items-center gap-1.5 font-semibold tracking-tight text-zinc-100">
          <span className="grid h-6 w-6 place-items-center rounded bg-sky-600 text-xs font-bold">CT</span>
          <span className="hidden sm:inline">{t('appName')}</span>
        </div>
        <select
          className="max-w-[46vw] truncate rounded border border-zinc-700 bg-zinc-900 px-1.5 py-1 text-xs sm:max-w-xs"
          value={caseManifest ? `${dataset?.id}/${caseManifest.id}` : ''}
          title={t('case')}
          onChange={(e) => { const [d, c] = e.target.value.split('/'); void openCase(d, c); }}
        >
          {caseManifest?.id.startsWith('local-') && <option value={`${dataset?.id}/${caseManifest.id}`}>{caseManifest.title[lang]}</option>}
          {cases.map((c) => <option key={c.ds + c.id} value={`${c.ds}/${c.id}`}>{c.title[lang]}</option>)}
        </select>
        <nav className="order-last flex w-full gap-1 overflow-x-auto sm:order-none sm:ml-2 sm:w-auto">
          {MODES.map((m) => (
            <button key={m} className={`tab ${mode === m ? 'tab-on' : ''}`} onClick={() => set({ mode: m, hideLabelNames: false })}>{t(m)}</button>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-1">
          <Popover label={<span>🔖<span className="hidden md:inline"> {t('bookmarks')}</span></span>} align="right" wide><Bookmarks /></Popover>
          <Popover label="📂" title={t('openLocal')} align="right" wide><LocalOpen /></Popover>
          <button className="tb-btn font-semibold" title="TH / EN" onClick={() => set({ lang: lang === 'th' ? 'en' : 'th' })}>{lang === 'th' ? 'EN' : 'ไทย'}</button>
          <button className="tb-btn" title={t('help')} onClick={() => set({ helpOpen: true })}>?</button>
        </div>
      </header>
      <Toolbar />

      <div className="relative flex min-h-0 flex-1 flex-col md:flex-row">
        {sidebarOpen && (
          <aside className="absolute inset-y-0 left-0 z-30 w-72 max-w-[85vw] border-r border-zinc-800 bg-zinc-950/95 backdrop-blur lg:static lg:z-auto lg:bg-zinc-950">
            <Sidebar />
          </aside>
        )}
        <main className="relative min-h-0 min-w-0 flex-1">
          <ViewerGrid />
          <div className="pointer-events-none absolute bottom-2 left-2 right-2 z-20 flex flex-col items-start gap-2 sm:right-auto">
            {mode === 'explore' && <InfoPanel />}
          </div>
          {loading && <LoadingBar />}
          {error && (
            <div className="absolute left-1/2 top-4 z-40 -translate-x-1/2 rounded-md border border-red-800 bg-red-950/90 px-4 py-2 text-sm text-red-200">
              {t('error')}: {error} <button className="ml-2 underline" onClick={() => set({ error: null })}>{t('close')}</button>
            </div>
          )}
        </main>
        {mode !== 'explore' && (
          <aside className="max-h-[48%] shrink-0 overflow-y-auto border-t border-zinc-800 bg-zinc-950 md:max-h-none md:w-96 md:border-l md:border-t-0">
            <ModePanel />
          </aside>
        )}
      </div>

      <footer className="flex items-center gap-2 border-t border-zinc-800 bg-zinc-950 px-3 py-1 text-[11px] text-amber-300/90">
        <span>⚠</span>
        <span className="truncate">{t('disclaimer')}</span>
        {caseManifest?.license && <span className="ml-auto hidden truncate text-zinc-500 md:inline">{t('source')}: {caseManifest.source} · {t('license')}: {caseManifest.license}</span>}
      </footer>

      {!disclaimerAccepted && <Disclaimer />}
      <HelpDialog />
      {toast && <div className="fixed bottom-10 left-1/2 z-50 -translate-x-1/2 rounded-full bg-zinc-800 px-4 py-1.5 text-sm text-zinc-100 shadow-lg">{toast}</div>}
    </div>
  );
}

function LoadingBar() {
  const t = useT();
  const loading = useStore((s) => s.loading)!;
  const hasLevel = useStore((s) => !!s.level);
  const pct = Math.round(loading.progress * 100);
  if (hasLevel) {
    return (
      <div className="pointer-events-none absolute right-3 top-3 z-30 rounded bg-zinc-900/90 px-3 py-1 text-xs text-zinc-300">
        {t('refining')} {loading.stage === 'download' ? `${pct}%` : ''}
      </div>
    );
  }
  return (
    <div className="absolute inset-0 z-30 grid place-items-center bg-black/70">
      <div className="w-64 text-center text-sm">
        <div className="mb-2 text-zinc-300">{t('loading')} {loading.level} · {loading.stage} {loading.stage === 'download' ? `${pct}%` : ''}</div>
        <div className="h-1.5 overflow-hidden rounded bg-zinc-800"><div className="h-full bg-sky-500 transition-all" style={{ width: `${loading.stage === 'download' ? pct : 100}%` }} /></div>
      </div>
    </div>
  );
}

function Disclaimer() {
  const t = useT();
  const set = useStore((s) => s.set);
  const lang = useStore((s) => s.lang);
  const [l2] = useState(lang === 'th' ? 'en' : 'th');
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/80 p-4">
      <div className="max-w-md rounded-xl border border-amber-700/60 bg-zinc-950 p-5 shadow-2xl">
        <h2 className="mb-2 text-lg font-semibold text-amber-300">⚠ {t('disclaimer')}</h2>
        <p className="text-sm leading-relaxed text-zinc-300">{t('disclaimerLong')}</p>
        <p className="mt-2 text-xs text-zinc-500">{l2 === 'en' ? 'For education only – not for diagnosis.' : 'เพื่อการศึกษาเท่านั้น ไม่ใช่เพื่อการวินิจฉัย'}</p>
        <div className="mt-4 flex justify-end gap-2">
          <button className="tb-btn" onClick={() => set({ lang: lang === 'th' ? 'en' : 'th' })}>{lang === 'th' ? 'English' : 'ภาษาไทย'}</button>
          <button className="rounded-md bg-sky-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-sky-500" onClick={() => set({ disclaimerAccepted: true })}>{t('accept')}</button>
        </div>
      </div>
    </div>
  );
}
