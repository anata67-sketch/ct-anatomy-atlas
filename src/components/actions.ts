import { useStore } from '../store';
import { viewer } from '../viewer/engine';
import { WINDOW_PRESETS } from '../viewer/presets';
import type { LabelDef, Lang } from '../data/catalog';

export function focusLabel(id: number, opts: { highlight?: boolean } = {}) {
  const st = useStore.getState();
  if (st.hidden[id]) st.setHidden([id], false);
  st.set({ selected: id, highlight: opts.highlight === false ? [] : [id] });
  const ok = viewer.jumpToLabel(id);
  if (!ok) st.notify(st.lang === 'th' ? 'ไม่มีโครงสร้างนี้ในเคสนี้' : 'Not present in this case');
}

export function applyPreset(id: string) {
  const p = WINDOW_PRESETS.find((x) => x.id === id);
  if (p) useStore.getState().set({ ww: p.ww, wl: p.wl, presetId: p.id });
}

const norm = (s: string) => s.toLowerCase().replace(/[_\-\s]+/g, ' ').trim();

/** Rank labels for a query (TH or EN, partial match). */
export function searchLabels(q: string, labels: Iterable<LabelDef>, lang: Lang): LabelDef[] {
  const nq = norm(q);
  if (!nq) return [];
  const scored: [number, LabelDef][] = [];
  for (const l of labels) {
    const fields = [norm(l.name.th), norm(l.name.en), norm(l.key)];
    let best = Infinity;
    fields.forEach((f, i) => {
      if (f === nq) best = Math.min(best, 0 + i * 0.1);
      else if (f.startsWith(nq)) best = Math.min(best, 1 + i * 0.1);
      else if (f.split(' ').some((w) => w.startsWith(nq))) best = Math.min(best, 2 + i * 0.1);
      else if (f.includes(nq)) best = Math.min(best, 3 + i * 0.1);
    });
    if (best < Infinity) scored.push([best + (lang === 'th' ? 0 : 0), l]);
  }
  return scored.sort((a, b) => a[0] - b[0] || a[1].id - b[1].id).map((x) => x[1]);
}

/** Encode the current view into a URL hash. */
export function shareUrl() {
  const st = useStore.getState();
  const p = st.crosshair;
  const parts = [
    `d=${encodeURIComponent(st.dataset?.id ?? '')}`,
    `c=${encodeURIComponent(st.caseManifest?.id ?? '')}`,
    p ? `p=${p.map((v) => v.toFixed(1)).join(',')}` : '',
    `w=${st.ww},${st.wl}`,
    st.selected ? `s=${st.selected}` : '',
    `ly=${st.layout}`,
    `v=${st.mainView}`,
  ].filter(Boolean);
  return `${location.origin}${location.pathname}#${parts.join('&')}`;
}

export function parseHash(): Record<string, string> {
  const h = location.hash.replace(/^#/, '');
  const out: Record<string, string> = {};
  h.split('&').forEach((kv) => {
    const [k, v] = kv.split('=');
    if (k && v !== undefined) out[k] = decodeURIComponent(v);
  });
  return out;
}

export async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    window.prompt('Copy:', text);
    return false;
  }
}
