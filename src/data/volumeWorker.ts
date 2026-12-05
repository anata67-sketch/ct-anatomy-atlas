/// <reference lib="webworker" />
import { parseNifti } from './nifti';
import { parseDicomSeries } from './dicom';
import type { LabelStat, VolumeData, WorkerRequest, WorkerResponse, Vec3, LoadedLevel } from './volumeTypes';

const post = (msg: WorkerResponse, transfer: Transferable[] = []) =>
  (self as unknown as DedicatedWorkerGlobalScope).postMessage(msg, transfer);

self.onmessage = async (e: MessageEvent<WorkerRequest>) => {
  const req = e.data;
  try {
    let ct: VolumeData;
    let seg: VolumeData | null = null;
    if (req.type === 'load') {
      const urls = [req.ctUrl, req.segUrl].filter(Boolean) as string[];
      const totals = new Array(urls.length).fill(0);
      const loaded = new Array(urls.length).fill(0);
      const report = () => post({ type: 'progress', reqId: req.reqId, loaded: sum(loaded), total: sum(totals), stage: 'download' });
      const bufs = await Promise.all(urls.map((u, i) => fetchBytes(u, (l, t) => { loaded[i] = l; totals[i] = t; report(); })));
      post({ type: 'progress', reqId: req.reqId, loaded: 1, total: 1, stage: 'parse' });
      ct = parseNifti(bufs[0], 'ct');
      if (bufs[1]) seg = parseNifti(bufs[1], 'seg');
    } else {
      post({ type: 'progress', reqId: req.reqId, loaded: 0, total: 1, stage: 'parse' });
      const first = req.ctFiles[0];
      if (req.ctFiles.length === 1 && /\.nii(\.gz)?$/i.test(first.name)) {
        ct = parseNifti(await readFile(first), 'ct');
      } else {
        ct = await parseDicomSeries(req.ctFiles);
      }
      if (req.segFile) seg = parseNifti(await readFile(req.segFile), 'seg');
    }
    if (seg && seg.dimensions.join() !== ct.dimensions.join()) {
      throw new Error(`Segmentation grid ${seg.dimensions.join('×')} does not match CT ${ct.dimensions.join('×')}`);
    }
    post({ type: 'progress', reqId: req.reqId, loaded: 1, total: 1, stage: 'stats' });
    const stats = seg ? computeStats(seg) : {};
    const level: LoadedLevel = { ct, seg, stats, name: req.name };
    const transfer: Transferable[] = [ct.data.buffer as ArrayBuffer];
    if (seg) transfer.push(seg.data.buffer as ArrayBuffer);
    post({ type: 'done', reqId: req.reqId, level }, transfer);
  } catch (err) {
    post({ type: 'error', reqId: req.reqId, message: err instanceof Error ? err.message : String(err) });
  }
};

const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);

async function readFile(f: File): Promise<ArrayBuffer> {
  const gz = /\.gz$/i.test(f.name);
  if (!gz) return f.arrayBuffer();
  return new Response(f.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}

/** Fetch a (possibly gzipped) file, reporting compressed-byte progress, and return decompressed bytes. */
async function fetchBytes(url: string, onProgress: (loaded: number, total: number) => void): Promise<ArrayBuffer> {
  const res = await fetch(url);
  if (!res.ok || !res.body) throw new Error(`HTTP ${res.status} for ${url}`);
  const total = Number(res.headers.get('Content-Length')) || 0;
  let loaded = 0;
  const counter = new TransformStream<Uint8Array, Uint8Array>({
    transform(chunk, ctrl) {
      loaded += chunk.byteLength;
      onProgress(loaded, Math.max(total, loaded));
      ctrl.enqueue(chunk);
    },
  });
  let stream: ReadableStream<Uint8Array> = res.body.pipeThrough(counter);
  // Servers may already have removed the gzip layer (Content-Encoding) – sniff the magic bytes.
  const [a, b] = stream.tee();
  const reader = a.getReader();
  const { value } = await reader.read();
  reader.cancel().catch(() => {});
  const isGz = !!value && value[0] === 0x1f && value[1] === 0x8b;
  stream = isGz ? b.pipeThrough(new DecompressionStream('gzip') as unknown as ReadableWritablePair<Uint8Array, Uint8Array>) : b;
  return new Response(stream).arrayBuffer();
}

/** One pass for counts/centroids/bbox/per-slice area, a second pass for the anchor voxel. */
function computeStats(seg: VolumeData): Record<number, LabelStat> {
  const [nx, ny, nz] = seg.dimensions;
  const d = seg.data as Uint8Array;
  const cnt = new Float64Array(256), sx = new Float64Array(256), sy = new Float64Array(256), sz = new Float64Array(256);
  const mn = [new Int32Array(256).fill(1e9), new Int32Array(256).fill(1e9), new Int32Array(256).fill(1e9)];
  const mx = [new Int32Array(256).fill(-1), new Int32Array(256).fill(-1), new Int32Array(256).fill(-1)];
  const area = new Uint32Array(256 * nz);
  let p = 0;
  for (let k = 0; k < nz; k++) {
    for (let j = 0; j < ny; j++) {
      for (let i = 0; i < nx; i++, p++) {
        const v = d[p];
        if (!v) continue;
        cnt[v]++; sx[v] += i; sy[v] += j; sz[v] += k;
        area[v * nz + k]++;
        if (i < mn[0][v]) mn[0][v] = i; if (i > mx[0][v]) mx[0][v] = i;
        if (j < mn[1][v]) mn[1][v] = j; if (j > mx[1][v]) mx[1][v] = j;
        if (k < mn[2][v]) mn[2][v] = k; if (k > mx[2][v]) mx[2][v] = k;
      }
    }
  }
  const [px, py, pz] = seg.spacing;
  const voxMl = (px * py * pz) / 1000;
  const cx = new Float64Array(256), cy = new Float64Array(256), cz = new Float64Array(256);
  const best = new Float64Array(256).fill(Infinity);
  const anchor = new Int32Array(256 * 3);
  for (let v = 1; v < 256; v++) if (cnt[v]) { cx[v] = sx[v] / cnt[v]; cy[v] = sy[v] / cnt[v]; cz[v] = sz[v] / cnt[v]; }
  p = 0;
  for (let k = 0; k < nz; k++) {
    for (let j = 0; j < ny; j++) {
      for (let i = 0; i < nx; i++, p++) {
        const v = d[p];
        if (!v) continue;
        const dx = (i - cx[v]) * px, dy = (j - cy[v]) * py, dz = (k - cz[v]) * pz;
        const dist = dx * dx + dy * dy + dz * dz;
        if (dist < best[v]) { best[v] = dist; anchor[v * 3] = i; anchor[v * 3 + 1] = j; anchor[v * 3 + 2] = k; }
      }
    }
  }
  const out: Record<number, LabelStat> = {};
  for (let v = 1; v < 256; v++) {
    if (!cnt[v]) continue;
    let bestSlice = 0, bestArea = -1;
    for (let k = 0; k < nz; k++) if (area[v * nz + k] > bestArea) { bestArea = area[v * nz + k]; bestSlice = k; }
    out[v] = {
      id: v,
      voxels: cnt[v],
      volumeMl: cnt[v] * voxMl,
      anchor: [anchor[v * 3], anchor[v * 3 + 1], anchor[v * 3 + 2]] as Vec3,
      centroid: [cx[v], cy[v], cz[v]],
      bboxMin: [mn[0][v], mn[1][v], mn[2][v]],
      bboxMax: [mx[0][v], mx[1][v], mx[2][v]],
      bestSlice,
    };
  }
  return out;
}
