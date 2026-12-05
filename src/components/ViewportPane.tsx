import { useEffect, useRef, useState } from 'react';
import { viewer, ANNOTATION_TOOLS } from '../viewer/engine';
import { useStore, labelName, type ViewId } from '../store';
import { useT } from '../i18n';
import { sampleAt } from '../data/geometry';

const ORIENT: Record<string, [string, string, string, string]> = {
  // left, right, top, bottom (radiological convention)
  axial: ['R', 'L', 'A', 'P'],
  coronal: ['R', 'L', 'S', 'I'],
  sagittal: ['A', 'P', 'S', 'I'],
};
// line colours for the other planes (Slicer-like: axial red, coronal green, sagittal yellow)
const PLANE_COLOR = { axial: '#ef4444', coronal: '#22c55e', sagittal: '#eab308' };
// which plane appears as the vertical / horizontal line in each view
const LINES: Record<string, { v: keyof typeof PLANE_COLOR; h: keyof typeof PLANE_COLOR }> = {
  axial: { v: 'sagittal', h: 'coronal' },
  coronal: { v: 'sagittal', h: 'axial' },
  sagittal: { v: 'coronal', h: 'axial' },
};

export const overlayRefs: Partial<Record<ViewId, SVGSVGElement | null>> = {};

export default function ViewportPane({ view, hidden }: { view: ViewId; hidden: boolean }) {
  const elRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const t = useT();
  const active = useStore((s) => s.activeView === view);
  const tool = useStore((s) => s.tool);
  const hasLevel = useStore((s) => !!s.level);
  const [slice, setSlice] = useState({ index: 0, count: 1 });
  const mainView = useStore((s) => s.mainView);
  const layout = useStore((s) => s.layout);
  const is2d = view !== '3d';

  useEffect(() => {
    if (elRef.current) void viewer.attach(view, elRef.current);
    overlayRefs[view] = svgRef.current;
  }, [view]);

  // crosshair + slice info redraw on every render of this viewport
  useEffect(() => {
    if (!is2d) return;
    const draw = () => {
      const svg = svgRef.current;
      const st = useStore.getState();
      if (!svg) return;
      const info = viewer.sliceInfo(view);
      setSlice((s) => (s.index === info.index && s.count === info.count ? s : info));
      const p = st.crosshair;
      const c = p ? viewer.worldToCanvas(view, p) : null;
      const vline = svg.querySelector<SVGLineElement>('[data-l="v"]')!;
      const hline = svg.querySelector<SVGLineElement>('[data-l="h"]')!;
      const vline2 = svg.querySelector<SVGLineElement>('[data-l="v2"]')!;
      const hline2 = svg.querySelector<SVGLineElement>('[data-l="h2"]')!;
      if (!c || st.mode === 'flashcards') {
        [vline, hline, vline2, hline2].forEach((l) => l.setAttribute('visibility', 'hidden'));
        return;
      }
      const w = svg.clientWidth, h = svg.clientHeight, gap = 14;
      const set = (l: SVGLineElement, x1: number, y1: number, x2: number, y2: number) => {
        l.setAttribute('x1', String(x1)); l.setAttribute('y1', String(y1));
        l.setAttribute('x2', String(x2)); l.setAttribute('y2', String(y2));
        l.setAttribute('visibility', 'visible');
      };
      set(vline, c[0], 0, c[0], c[1] - gap);
      set(vline2, c[0], c[1] + gap, c[0], h);
      set(hline, 0, c[1], c[0] - gap, c[1]);
      set(hline2, c[0] + gap, c[1], w, c[1]);
    };
    const off = viewer.onRendered(view, draw);
    window.addEventListener('resize', draw);
    return () => { off(); window.removeEventListener('resize', draw); };
  }, [view, is2d]);

  // pointer interaction: tap = identify, vertical drag/swipe = scroll slices
  useEffect(() => {
    const el = elRef.current;
    if (!el || !is2d) return;
    const pointers = new Map<number, { x: number; y: number }>();
    let start: { x: number; y: number; t: number } | null = null;
    let accum = 0;
    let dragged = false;
    let hoverRaf = 0;

    const local = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const onDown = (e: PointerEvent) => {
      useStore.getState().set({ activeView: view });
      pointers.set(e.pointerId, local(e));
      if (useStore.getState().tool !== 'pointer' || pointers.size > 1 || e.button !== 0) { start = null; return; }
      start = { ...local(e), t: Date.now() };
      accum = 0;
      dragged = false;
    };
    const onMove = (e: PointerEvent) => {
      const p = local(e);
      // HU / label under pointer (mouse only)
      if (e.pointerType === 'mouse') {
        cancelAnimationFrame(hoverRaf);
        hoverRaf = requestAnimationFrame(() => {
          const w = viewer.canvasToWorld(view, p.x, p.y);
          const lv = useStore.getState().level;
          if (!w || !lv) return;
          useStore.getState().set({ hover: { world: w, hu: sampleAt(lv.ct, w), label: sampleAt(lv.seg, w) ?? 0 } });
        });
      }
      if (!start || !pointers.has(e.pointerId) || pointers.size > 1) return;
      const dy = p.y - start.y;
      if (!dragged && Math.abs(dy) > 6) dragged = true;
      if (dragged) {
        const step = e.pointerType === 'mouse' ? 4 : 10;
        const total = Math.trunc(dy / step);
        if (total !== accum) { viewer.scroll(view, -(total - accum)); accum = total; }
      }
    };
    const onUp = (e: PointerEvent) => {
      pointers.delete(e.pointerId);
      if (!start) return;
      if (!dragged) {
        const p = local(e);
        const res = viewer.pick(view, p.x, p.y);
        if (res) {
          const st = useStore.getState();
          if (st.mode === 'quiz') return;
          st.set({ selected: res.label || null, highlight: [], hover: { world: res.world, hu: res.hu, label: res.label } });
        }
      }
      start = null;
    };
    const onLeave = () => { useStore.getState().set({ hover: null }); };
    el.addEventListener('pointerdown', onDown);
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerup', onUp);
    el.addEventListener('pointercancel', onUp);
    el.addEventListener('pointerleave', onLeave);
    return () => {
      el.removeEventListener('pointerdown', onDown);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerup', onUp);
      el.removeEventListener('pointercancel', onUp);
      el.removeEventListener('pointerleave', onLeave);
    };
  }, [view, is2d]);

  const o = ORIENT[view];
  const lines = LINES[view];
  const cursor = !is2d ? 'cursor-grab' : tool === 'pointer' ? 'cursor-crosshair' : ANNOTATION_TOOLS.includes(tool) ? 'cursor-cell' : 'cursor-move';
  const big = layout === '1x3' && mainView === view;

  return (
    <div
      className={`relative min-h-0 min-w-0 overflow-hidden rounded-md border bg-black ${active ? 'border-sky-500/70' : 'border-zinc-800'} ${hidden ? 'hidden' : ''} ${big ? 'row-span-3' : ''}`}
      onPointerDown={() => useStore.getState().set({ activeView: view })}
      onDoubleClick={() => {
        const st = useStore.getState();
        if (st.layout === '1x1') st.set({ layout: '2x2' });
        else st.set({ layout: '1x1', mainView: view });
      }}
    >
      <div ref={elRef} className={`absolute inset-0 touch-none select-none ${cursor}`} />
      <svg ref={svgRef} className="pointer-events-none absolute inset-0 h-full w-full">
        {is2d && (
          <>
            <line data-l="v" stroke={PLANE_COLOR[lines.v]} strokeWidth={1} opacity={0.85} visibility="hidden" />
            <line data-l="v2" stroke={PLANE_COLOR[lines.v]} strokeWidth={1} opacity={0.85} visibility="hidden" />
            <line data-l="h" stroke={PLANE_COLOR[lines.h]} strokeWidth={1} opacity={0.85} visibility="hidden" />
            <line data-l="h2" stroke={PLANE_COLOR[lines.h]} strokeWidth={1} opacity={0.85} visibility="hidden" />
          </>
        )}
      </svg>
      {/* labels */}
      <div className="pointer-events-none absolute left-2 top-1.5 flex items-center gap-2 text-[11px] font-medium uppercase tracking-wide">
        <span className="rounded px-1.5 py-0.5" style={{ background: is2d ? PLANE_COLOR[view as keyof typeof PLANE_COLOR] + '33' : '#0ea5e933', color: is2d ? PLANE_COLOR[view as keyof typeof PLANE_COLOR] : '#7dd3fc' }}>
          {t(view)}
        </span>
        {is2d && hasLevel && <span className="text-zinc-400 normal-case">{t('slice')} {slice.index + 1}/{slice.count}</span>}
      </div>
      {is2d && (
        <>
          <span className="orient left-1.5 top-1/2 -translate-y-1/2">{o[0]}</span>
          <span className="orient right-1.5 top-1/2 -translate-y-1/2">{o[1]}</span>
          <span className="orient left-1/2 top-7 -translate-x-1/2">{o[2]}</span>
          <span className="orient bottom-1.5 left-1/2 -translate-x-1/2">{o[3]}</span>
        </>
      )}
      {is2d && hasLevel && slice.count > 1 && (
        <input
          type="range"
          aria-label={`${t('slice')} ${t(view)}`}
          className="slice-slider absolute bottom-2 right-1 top-8 w-5"
          min={0}
          max={slice.count - 1}
          value={slice.index}
          onChange={(e) => viewer.setSlice(view, Number(e.target.value))}
          onPointerDown={(e) => e.stopPropagation()}
        />
      )}
      {view === '3d' && <ThreeDHint />}
      <HoverReadout view={view} />
    </div>
  );
}

function ThreeDHint() {
  const lang = useStore((s) => s.lang);
  return (
    <div className="pointer-events-none absolute bottom-1.5 left-2 text-[10px] text-zinc-500">
      {lang === 'th' ? 'ลากเพื่อหมุน · ล้อ/บีบนิ้วเพื่อซูม' : 'Drag to rotate · wheel/pinch to zoom'}
    </div>
  );
}

function HoverReadout({ view }: { view: ViewId }) {
  const active = useStore((s) => s.activeView === view);
  const hover = useStore((s) => (s.activeView === view ? s.hover : null));
  const labels = useStore((s) => s.labels);
  const lang = useStore((s) => s.lang);
  const hideNames = useStore((s) => s.hideLabelNames);
  if (!active || !hover || view === '3d') return null;
  const l = labels.get(hover.label);
  return (
    <div className="pointer-events-none absolute bottom-1.5 left-2 rounded bg-black/60 px-1.5 py-0.5 font-mono text-[11px] text-zinc-200">
      {hover.hu !== null ? `${hover.hu} HU` : '—'}
      {!hideNames && l ? <span className="ml-2 font-sans" style={{ color: l.color }}>{labelName(l, lang)}</span> : null}
    </div>
  );
}
