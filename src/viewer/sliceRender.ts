import type { LoadedLevel } from '../data/volumeTypes';
import type { LabelDef, Lang } from '../data/catalog';
import { axialMapping } from '../data/geometry';

export interface SliceImage {
  /** physical-aspect canvas */
  canvas: HTMLCanvasElement;
  /** k index rendered */
  k: number;
  /** map from screen pixel (in canvas coords) → slice-local (x,y) grid coords */
  scale: [number, number];
  gridW: number;
  gridH: number;
}

/** Read the axial slice k into a screen-oriented grid (radiological: patient right on the left). */
function sliceGrid(level: LoadedLevel, k: number) {
  const ct = level.ct;
  const m = axialMapping(ct);
  const dims = ct.dimensions;
  const W = dims[m.x.axis], H = dims[m.y.axis];
  const nx = dims[0], ny = dims[1];
  const strides = [1, nx, nx * ny];
  const kk = m.z.flip ? dims[m.z.axis] - 1 - k : k;
  const hu = new Int16Array(W * H);
  const lab = new Uint8Array(W * H);
  const segData = level.seg?.data as Uint8Array | undefined;
  for (let y = 0; y < H; y++) {
    const vy = m.y.flip ? H - 1 - y : y;
    for (let x = 0; x < W; x++) {
      const vx = m.x.flip ? W - 1 - x : x;
      const idx = vx * strides[m.x.axis] + vy * strides[m.y.axis] + kk * strides[m.z.axis];
      hu[y * W + x] = ct.data[idx];
      if (segData) lab[y * W + x] = segData[idx];
    }
  }
  const sp = ct.spacing;
  return { W, H, hu, lab, sx: sp[m.x.axis], sy: sp[m.y.axis], m };
}

/** Number of axial slices, and k (in rendered order, inferior→superior) for a voxel k. */
export function axialSliceCount(level: LoadedLevel) {
  const m = axialMapping(level.ct);
  return level.ct.dimensions[m.z.axis];
}
export function voxelKToAxial(level: LoadedLevel, voxelK: number) {
  const m = axialMapping(level.ct);
  return m.z.flip ? level.ct.dimensions[m.z.axis] - 1 - voxelK : voxelK;
}

function hexToRgb(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function renderAxial(
  level: LoadedLevel,
  k: number,
  opts: { ww: number; wl: number; labels: Map<number, LabelDef>; overlay: 'none' | 'outline' | 'fill'; only?: number[]; targetPx?: number; marker?: number },
): SliceImage {
  const g = sliceGrid(level, k);
  const base = document.createElement('canvas');
  base.width = g.W; base.height = g.H;
  const ctx = base.getContext('2d')!;
  const img = ctx.createImageData(g.W, g.H);
  const lo = opts.wl - opts.ww / 2;
  const only = opts.only ? new Set(opts.only) : null;
  const colors = new Map<number, number[]>();
  opts.labels.forEach((l, id) => colors.set(id, hexToRgb(l.color)));
  for (let i = 0; i < g.W * g.H; i++) {
    let v = ((g.hu[i] - lo) / opts.ww) * 255;
    v = v < 0 ? 0 : v > 255 ? 255 : v;
    let r = v, gg = v, b = v;
    const lab = g.lab[i];
    if (lab && opts.overlay === 'fill' && (!only || only.has(lab))) {
      const c = colors.get(lab) ?? [255, 255, 0];
      r = r * 0.55 + c[0] * 0.45; gg = gg * 0.55 + c[1] * 0.45; b = b * 0.55 + c[2] * 0.45;
    }
    img.data[i * 4] = r; img.data[i * 4 + 1] = gg; img.data[i * 4 + 2] = b; img.data[i * 4 + 3] = 255;
  }
  if (opts.overlay === 'outline') {
    for (let y = 1; y < g.H - 1; y++) {
      for (let x = 1; x < g.W - 1; x++) {
        const i = y * g.W + x;
        const lab = g.lab[i];
        if (!lab || (only && !only.has(lab))) continue;
        if (g.lab[i - 1] !== lab || g.lab[i + 1] !== lab || g.lab[i - g.W] !== lab || g.lab[i + g.W] !== lab) {
          const c = colors.get(lab) ?? [255, 255, 0];
          img.data[i * 4] = c[0]; img.data[i * 4 + 1] = c[1]; img.data[i * 4 + 2] = c[2];
        }
      }
    }
  }
  ctx.putImageData(img, 0, 0);
  return toPhysical(base, g, k, opts.targetPx ?? 512);
}

function toPhysical(base: HTMLCanvasElement, g: { W: number; H: number; sx: number; sy: number }, k: number, targetPx: number): SliceImage {
  const physW = g.W * g.sx, physH = g.H * g.sy;
  const s = targetPx / Math.max(physW, physH);
  const out = document.createElement('canvas');
  out.width = Math.round(physW * s); out.height = Math.round(physH * s);
  const c = out.getContext('2d')!;
  c.imageSmoothingEnabled = true;
  c.drawImage(base, 0, 0, out.width, out.height);
  return { canvas: out, k, scale: [out.width / g.W, out.height / g.H], gridW: g.W, gridH: g.H };
}

/**
 * Schematic "atlas drawing" of an axial slice generated from the label map:
 * flat colours, outlines, body silhouette and leader-line labels.
 */
export function renderAtlasDrawing(level: LoadedLevel, k: number, labels: Map<number, LabelDef>, lang: Lang, targetPx = 640, hidden: Record<number, boolean> = {}) {
  const g = sliceGrid(level, k);
  const base = document.createElement('canvas');
  base.width = g.W; base.height = g.H;
  const ctx = base.getContext('2d')!;
  const img = ctx.createImageData(g.W, g.H);
  const colors = new Map<number, number[]>();
  labels.forEach((l, id) => colors.set(id, hexToRgb(l.color)));
  const sums = new Map<number, { n: number; x: number; y: number }>();
  for (let i = 0; i < g.W * g.H; i++) {
    const lab = hidden[g.lab[i]] ? 0 : g.lab[i];
    let c: number[];
    if (lab) {
      c = colors.get(lab) ?? [200, 200, 200];
      const s = sums.get(lab) ?? { n: 0, x: 0, y: 0 };
      s.n++; s.x += i % g.W; s.y += Math.floor(i / g.W);
      sums.set(lab, s);
    } else if (g.hu[i] > -400) c = g.hu[i] < -50 ? [238, 226, 205] : [226, 205, 190]; // fat / other soft tissue
    else if (g.hu[i] > -950 && isInsideBody(g, i)) c = [214, 230, 240]; // air inside body (lungs/bowel)
    else c = [250, 248, 243]; // paper
    img.data.set([c[0], c[1], c[2], 255], i * 4);
  }
  // outlines between different labels
  for (let y = 1; y < g.H - 1; y++) {
    for (let x = 1; x < g.W - 1; x++) {
      const i = y * g.W + x;
      const lab = hidden[g.lab[i]] ? 0 : g.lab[i];
      const nb = [g.lab[i - 1], g.lab[i + 1], g.lab[i - g.W], g.lab[i + g.W]].map((v) => (hidden[v] ? 0 : v));
      if (lab && nb.some((v) => v !== lab)) img.data.set([70, 60, 55, 255], i * 4);
    }
  }
  ctx.putImageData(img, 0, 0);

  const margin = 150;
  const phys = toPhysical(base, g, k, targetPx);
  const out = document.createElement('canvas');
  out.width = phys.canvas.width + margin * 2;
  out.height = Math.max(phys.canvas.height, 200);
  const o = out.getContext('2d')!;
  o.fillStyle = '#faf8f3';
  o.fillRect(0, 0, out.width, out.height);
  o.drawImage(phys.canvas, margin, 0);

  // anchor = pixel of the label nearest its centroid in this slice
  const anchors: { id: number; x: number; y: number; n: number }[] = [];
  sums.forEach((s, id) => {
    if (s.n < 12) return;
    const cx = s.x / s.n, cy = s.y / s.n;
    let best = Infinity, bx = 0, by = 0;
    for (let i = 0; i < g.W * g.H; i++) {
      if (g.lab[i] !== id) continue;
      const x = i % g.W, y = Math.floor(i / g.W);
      const d = (x - cx) ** 2 + (y - cy) ** 2;
      if (d < best) { best = d; bx = x; by = y; }
    }
    anchors.push({ id, x: margin + (bx + 0.5) * phys.scale[0], y: (by + 0.5) * phys.scale[1], n: s.n });
  });
  anchors.sort((a, b) => b.n - a.n);
  const shown = anchors.slice(0, 18);
  const left = shown.filter((a) => a.x < out.width / 2).sort((a, b) => a.y - b.y);
  const right = shown.filter((a) => a.x >= out.width / 2).sort((a, b) => a.y - b.y);
  o.font = '12px system-ui, sans-serif';
  o.textBaseline = 'middle';
  const place = (list: typeof shown, side: 'l' | 'r') => {
    const step = out.height / (list.length + 1);
    list.forEach((a, idx) => {
      const ty = step * (idx + 1);
      const tx = side === 'l' ? margin - 8 : out.width - margin + 8;
      o.strokeStyle = 'rgba(40,40,40,0.75)';
      o.lineWidth = 0.8;
      o.beginPath(); o.moveTo(a.x, a.y); o.lineTo(tx, ty); o.stroke();
      o.fillStyle = '#222';
      o.beginPath(); o.arc(a.x, a.y, 2, 0, Math.PI * 2); o.fill();
      const name = labels.get(a.id)?.name[lang] ?? `#${a.id}`;
      o.textAlign = side === 'l' ? 'right' : 'left';
      wrapText(o, name, side === 'l' ? tx - 2 : tx + 2, ty, margin - 14);
    });
  };
  place(left, 'l');
  place(right, 'r');
  o.textAlign = 'left';
  o.fillStyle = '#666';
  o.font = '11px system-ui, sans-serif';
  o.fillText('R', margin + 4, 12);
  o.fillText('L', margin + phys.canvas.width - 12, 12);
  return out;
}

function wrapText(c: CanvasRenderingContext2D, text: string, x: number, y: number, maxW: number) {
  if (c.measureText(text).width <= maxW) { c.fillText(text, x, y); return; }
  const words = text.split(' ');
  let line = '';
  const lines: string[] = [];
  words.forEach((w) => {
    const t = line ? line + ' ' + w : w;
    if (c.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t;
  });
  if (line) lines.push(line);
  lines.forEach((l, i) => c.fillText(l, x, y + (i - (lines.length - 1) / 2) * 13));
}

function isInsideBody(g: { W: number; H: number; hu: Int16Array }, i: number) {
  // cheap test: soft tissue exists both left and right on the same row
  const y = Math.floor(i / g.W), x = i % g.W;
  let l = false, r = false;
  for (let xx = x - 1; xx >= 0; xx--) if (g.hu[y * g.W + xx] > -300) { l = true; break; }
  for (let xx = x + 1; xx < g.W; xx++) if (g.hu[y * g.W + xx] > -300) { r = true; break; }
  return l && r;
}
