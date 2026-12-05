import { useEffect } from 'react';
import { useStore, type Tool, type Layout } from '../store';
import { viewer } from '../viewer/engine';
import { WINDOW_PRESETS } from '../viewer/presets';
import { applyPreset } from './actions';
import { addCurrentBookmark } from './Bookmarks';

const TOOL_KEYS: Record<string, Tool> = { w: 'wl', p: 'pan', z: 'zoom', s: 'scroll', m: 'length', a: 'angle', r: 'roi', h: 'probe' };
const LAYOUTS: Layout[] = ['1x1', '2x2', '1x3'];

export function useShortcuts() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tgt = e.target as HTMLElement;
      if (tgt && (tgt.tagName === 'INPUT' || tgt.tagName === 'TEXTAREA' || tgt.tagName === 'SELECT' || tgt.isContentEditable)) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const st = useStore.getState();
      const k = e.key.toLowerCase();
      const view = st.activeView === '3d' ? 'axial' : st.activeView;
      const preset = WINDOW_PRESETS.find((p) => p.key === e.key);
      if (preset) applyPreset(preset.id);
      else if (TOOL_KEYS[k]) st.set({ tool: TOOL_KEYS[k] });
      else if (e.key === 'Escape') st.set({ tool: 'pointer', helpOpen: false });
      else if (e.key === 'ArrowUp' || e.key === 'PageUp') { viewer.scroll(view, e.key === 'PageUp' ? 10 : 1); e.preventDefault(); }
      else if (e.key === 'ArrowDown' || e.key === 'PageDown') { viewer.scroll(view, e.key === 'PageDown' ? -10 : -1); e.preventDefault(); }
      else if (k === 'l') st.set({ layout: LAYOUTS[(LAYOUTS.indexOf(st.layout) + 1) % LAYOUTS.length] });
      else if (k === 'o') st.set({ overlayOn: !st.overlayOn });
      else if (e.key === '[') st.set({ overlayOpacity: Math.max(0, +(st.overlayOpacity - 0.1).toFixed(2)) });
      else if (e.key === ']') st.set({ overlayOpacity: Math.min(1, +(st.overlayOpacity + 0.1).toFixed(2)) });
      else if (e.key === ' ') { st.set({ cine: { ...st.cine, playing: !st.cine.playing } }); e.preventDefault(); }
      else if (k === 'b') addCurrentBookmark();
      else if (k === 'f' || e.key === '/') { document.getElementById('atlas-search')?.focus(); if (!st.sidebarOpen) { st.set({ sidebarOpen: true }); setTimeout(() => document.getElementById('atlas-search')?.focus(), 50); } e.preventDefault(); }
      else if (k === 't') st.set({ lang: st.lang === 'th' ? 'en' : 'th' });
      else if (e.key === '?') st.set({ helpOpen: !st.helpOpen });
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}
