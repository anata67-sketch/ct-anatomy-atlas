import { useEffect, useRef, useState } from 'react';
import { useStore } from '../../store';
import { useT } from '../../i18n';
import { renderAtlasDrawing, renderAxial, axialSliceCount, voxelKToAxial } from '../../viewer/sliceRender';
import { worldToIjk, ijkToWorld } from '../../data/geometry';
import { axialMapping } from '../../data/geometry';
import { viewer } from '../../viewer/engine';
import { assetUrl } from '../../data/catalog';
import type { Vec3 } from '../../data/volumeTypes';

export default function ComparePanel() {
  const t = useT();
  const level = useStore((s) => s.level);
  const labels = useStore((s) => s.labels);
  const lang = useStore((s) => s.lang);
  const crosshair = useStore((s) => s.crosshair);
  const ww = useStore((s) => s.ww);
  const wl = useStore((s) => s.wl);
  const hidden = useStore((s) => s.hidden);
  const manifest = useStore((s) => s.caseManifest);
  const dataset = useStore((s) => s.dataset);
  const [fill, setFill] = useState(false);
  const ctRef = useRef<HTMLDivElement>(null);
  const atlasRef = useRef<HTMLDivElement>(null);

  let k = 0;
  if (level && crosshair) {
    const ijk = worldToIjk(level.ct, crosshair);
    const m = axialMapping(level.ct);
    k = voxelKToAxial(level, Math.round(ijk[m.z.axis]));
  }
  const n = level ? axialSliceCount(level) : 1;
  k = Math.max(0, Math.min(n - 1, k));

  useEffect(() => {
    if (!level || !ctRef.current || !atlasRef.current) return;
    const id = requestAnimationFrame(() => {
      const ct = renderAxial(level, k, { ww, wl, labels, overlay: fill ? 'fill' : 'none', targetPx: 420 });
      ct.canvas.className = 'w-full h-auto rounded';
      ctRef.current!.replaceChildren(ct.canvas);
      const atlas = renderAtlasDrawing(level, k, labels, lang, 420, hidden);
      atlas.className = 'w-full h-auto rounded';
      atlasRef.current!.replaceChildren(atlas);
    });
    return () => cancelAnimationFrame(id);
  }, [level, k, ww, wl, labels, lang, fill, hidden]);

  const setK = (newK: number) => {
    if (!level || !crosshair) return;
    const m = axialMapping(level.ct);
    const ijk = [...worldToIjk(level.ct, crosshair)] as Vec3;
    ijk[m.z.axis] = m.z.flip ? level.ct.dimensions[m.z.axis] - 1 - newK : newK;
    viewer.jumpTo(ijkToWorld(level.ct, ijk));
  };

  const refs = (manifest?.references ?? []).filter((r) => k >= r.sliceRange[0] && k <= r.sliceRange[1]);
  const caseBase = dataset && manifest ? dataset.cases.find((c) => c.id === manifest.id)?.manifest : undefined;

  return (
    <div className="space-y-3">
      <h3 className="font-semibold text-zinc-100">{t('compare')}</h3>
      <label className="flex items-center gap-2 text-xs text-zinc-400">
        {t('slice')} {n - k}/{n}
        <input type="range" className="flex-1" min={0} max={n - 1} value={n - 1 - k} onChange={(e) => setK(n - 1 - Number(e.target.value))} />
      </label>
      <div>
        <div className="mb-1 flex items-center justify-between text-xs text-zinc-400">
          <span>{t('ctImage')}</span>
          <label className="flex items-center gap-1"><input type="checkbox" checked={fill} onChange={(e) => setFill(e.target.checked)} />{t('overlay')}</label>
        </div>
        <div ref={ctRef} />
      </div>
      <div>
        <div className="mb-1 text-xs text-zinc-400">{t('atlasDrawing')}</div>
        <div ref={atlasRef} />
      </div>
      <div>
        <div className="mb-1 text-xs text-zinc-400">{t('references')}</div>
        {refs.length === 0 ? (
          <p className="text-xs leading-relaxed text-zinc-500">{t('noReferences')}</p>
        ) : refs.map((r, i) => (
          <figure key={i} className="mb-2">
            <img src={caseBase ? new URL(r.url, assetUrl(caseBase)).href : r.url} alt={r.title[lang]} className="w-full rounded" />
            <figcaption className="mt-1 text-[11px] text-zinc-500">{r.title[lang]} — {r.attribution} ({r.license})</figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}
