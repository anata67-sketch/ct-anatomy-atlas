import { useStore } from '../store';
import { viewer } from '../viewer/engine';
import { assetUrl, fetchJson, loadCatalog, type CaseManifest, type LabelSet, type TourDef, type LabelDef } from './catalog';
import type { LoadedLevel, WorkerRequest, WorkerResponse } from './volumeTypes';

let worker: Worker | null = null;
let reqSeq = 0;
let activeLoad = 0;
const pending = new Map<number, { resolve: (l: LoadedLevel) => void; reject: (e: Error) => void; onProgress: (stage: string, p: number) => void }>();

function getWorker() {
  if (!worker) {
    worker = new Worker(new URL('./volumeWorker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = (e: MessageEvent<WorkerResponse>) => {
      const m = e.data;
      const p = pending.get(m.reqId);
      if (!p) return;
      if (m.type === 'progress') p.onProgress(m.stage, m.total ? m.loaded / m.total : 0);
      else if (m.type === 'done') { pending.delete(m.reqId); p.resolve(m.level); }
      else { pending.delete(m.reqId); p.reject(new Error(m.message)); }
    };
  }
  return worker;
}

type ReqInput = WorkerRequest extends infer R ? (R extends WorkerRequest ? Omit<R, 'reqId'> : never) : never;

function request(req: ReqInput, onProgress: (stage: string, p: number) => void): Promise<LoadedLevel> {
  const reqId = ++reqSeq;
  return new Promise((resolve, reject) => {
    pending.set(reqId, { resolve, reject, onProgress });
    getWorker().postMessage({ ...req, reqId } as WorkerRequest);
  });
}

export async function bootCatalog() {
  const st = useStore.getState();
  try {
    const catalog = await loadCatalog();
    st.set({ catalog });
    return catalog;
  } catch (e) {
    st.set({ error: (e as Error).message });
    return null;
  }
}

async function loadDataset(datasetId: string) {
  const st = useStore.getState();
  const ds = st.catalog?.datasets.find((d) => d.id === datasetId);
  if (!ds) throw new Error('Unknown dataset ' + datasetId);
  if (st.dataset?.id === ds.id && st.labelSet) return ds;
  const labelSet = await fetchJson<LabelSet>(assetUrl(ds.labels));
  let tours: TourDef[] = [];
  if (ds.tours) {
    try { tours = (await fetchJson<{ tours: TourDef[] }>(assetUrl(ds.tours))).tours; } catch { /* optional */ }
  }
  const labels = new Map<number, LabelDef>(labelSet.labels.map((l) => [l.id, l]));
  st.set({ dataset: ds, labelSet, labels, tours });
  return ds;
}

/** Load a case: preview level first (if any), then the full-resolution level. */
export async function openCase(datasetId: string, caseId: string) {
  const loadId = ++activeLoad;
  const st = useStore.getState();
  st.set({ error: null, loading: { stage: 'manifest', progress: 0, level: '' } });
  try {
    const ds = await loadDataset(datasetId);
    const entry = ds.cases.find((c) => c.id === caseId) ?? ds.cases[0];
    if (!entry) throw new Error('No cases in dataset');
    const manifestUrl = assetUrl(entry.manifest);
    const manifest = await fetchJson<CaseManifest>(manifestUrl);
    if (useStore.getState().caseManifest?.id !== manifest.id) {
      useStore.getState().set({ crosshair: null, selected: null, highlight: [], hidden: {} });
    }
    useStore.getState().set({ caseManifest: manifest });
    const base = new URL('.', manifestUrl).href;
    const levels = manifest.levels;
    for (let i = 0; i < levels.length; i++) {
      const lv = levels[i];
      if (loadId !== activeLoad) return;
      const level = await request(
        { type: 'load', ctUrl: new URL(lv.ct, base).href, segUrl: lv.seg ? new URL(lv.seg, base).href : undefined, name: lv.name },
        (stage, p) => {
          if (loadId === activeLoad) useStore.getState().set({ loading: { stage, progress: p, level: lv.name } });
        },
      );
      if (loadId !== activeLoad) return;
      useStore.getState().set({ level, loading: i < levels.length - 1 ? { stage: 'refine', progress: 0, level: levels[i + 1].name } : null });
      await viewer.showLevel(level);
    }
    useStore.getState().set({ loading: null });
  } catch (e) {
    if (loadId === activeLoad) useStore.getState().set({ loading: null, error: (e as Error).message });
  }
}

/** Open local files: one NIfTI or a set of DICOM slices, plus an optional NIfTI label map. */
export async function openLocalFiles(ctFiles: File[], segFile?: File) {
  const loadId = ++activeLoad;
  const st = useStore.getState();
  st.set({ error: null, loading: { stage: 'parse', progress: 0, level: 'local' } });
  try {
    if (!st.labelSet && st.catalog?.datasets[0]) await loadDataset(st.catalog.datasets[0].id);
    const level = await request({ type: 'files', ctFiles, segFile, name: 'local' }, (stage, p) =>
      useStore.getState().set({ loading: { stage, progress: p, level: 'local' } }));
    if (loadId !== activeLoad) return;
    const dims = level.ct.dimensions;
    useStore.getState().set({
      caseManifest: {
        id: 'local-' + Date.now(),
        title: { en: ctFiles.length > 1 ? `Local DICOM (${ctFiles.length} files)` : ctFiles[0].name, th: ctFiles.length > 1 ? `DICOM ในเครื่อง (${ctFiles.length} ไฟล์)` : ctFiles[0].name },
        levels: [],
        dimensions: dims,
        spacing: level.ct.spacing,
      },
      crosshair: null, selected: null, highlight: [], hidden: {},
      level, loading: null,
    });
    await viewer.showLevel(level);
  } catch (e) {
    useStore.getState().set({ loading: null, error: (e as Error).message });
  }
}
