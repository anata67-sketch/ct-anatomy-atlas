import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { CaseManifest, DatasetEntry, LabelDef, LabelSet, Lang, TourDef, Catalog } from './data/catalog';
import type { LoadedLevel, Vec3 } from './data/volumeTypes';

export type ViewId = 'axial' | 'coronal' | 'sagittal' | '3d';
export type Layout = '1x3' | '2x2' | '1x1';
export type Tool = 'pointer' | 'wl' | 'pan' | 'zoom' | 'scroll' | 'length' | 'angle' | 'roi' | 'probe' | 'arrow' | 'text';
export type Mode = 'explore' | 'quiz' | 'flashcards' | 'tour' | 'compare';
export type VrMode = 'vr' | 'mip' | 'minip' | 'organs';

export interface Bookmark {
  id: string;
  caseId: string;
  point: Vec3;
  ww: number;
  wl: number;
  label: number | null;
  note: string;
  title: string;
  created: number;
}

export interface QuizRecord { labelId: number; answer: number | null; correct: boolean; at: number }

interface State {
  lang: Lang;
  catalog: Catalog | null;
  dataset: DatasetEntry | null;
  labelSet: LabelSet | null;
  labels: Map<number, LabelDef>;
  tours: TourDef[];
  caseManifest: CaseManifest | null;
  level: LoadedLevel | null;
  loading: { stage: string; progress: number; level: string } | null;
  error: string | null;

  layout: Layout;
  mainView: ViewId;
  activeView: ViewId;
  tool: Tool;
  ww: number;
  wl: number;
  presetId: string | null;

  overlayOn: boolean;
  overlayOpacity: number;
  hidden: Record<number, boolean>;
  selected: number | null;
  highlight: number[];
  crosshair: Vec3 | null;
  hover: { hu: number | null; label: number; world: Vec3 } | null;

  mode: Mode;
  hideLabelNames: boolean;
  vr: { mode: VrMode; preset: string; clip: { x: [number, number]; y: [number, number]; z: [number, number] }; organsWithCt: boolean };
  cine: { playing: boolean; fps: number };
  sidebarOpen: boolean;
  helpOpen: boolean;
  disclaimerAccepted: boolean;
  bookmarks: Bookmark[];
  quizHistory: QuizRecord[];
  toast: string | null;

  set: (p: Partial<State>) => void;
  setHidden: (ids: number[], hidden: boolean) => void;
  showOnly: (ids: number[] | null) => void;
  setVr: (p: Partial<State['vr']>) => void;
  addBookmark: (b: Bookmark) => void;
  updateBookmark: (id: string, p: Partial<Bookmark>) => void;
  removeBookmark: (id: string) => void;
  notify: (msg: string) => void;
}

let toastTimer: ReturnType<typeof setTimeout> | undefined;

export const useStore = create<State>()(
  persist(
    (set, get) => ({
      lang: 'th',
      catalog: null,
      dataset: null,
      labelSet: null,
      labels: new Map(),
      tours: [],
      caseManifest: null,
      level: null,
      loading: null,
      error: null,

      layout: typeof window !== 'undefined' && window.innerWidth < 768 ? '1x1' : '2x2',
      mainView: 'axial',
      activeView: 'axial',
      tool: 'pointer',
      ww: 400,
      wl: 40,
      presetId: 'soft',

      overlayOn: true,
      overlayOpacity: 0.45,
      hidden: {},
      selected: null,
      highlight: [],
      crosshair: null,
      hover: null,

      mode: 'explore',
      hideLabelNames: false,
      vr: { mode: 'vr', preset: 'CT-Bone', clip: { x: [0, 1], y: [0, 1], z: [0, 1] }, organsWithCt: false },
      cine: { playing: false, fps: 8 },
      sidebarOpen: typeof window !== 'undefined' && window.innerWidth >= 1024,
      helpOpen: false,
      disclaimerAccepted: false,
      bookmarks: [],
      quizHistory: [],
      toast: null,

      set: (p) => set(p),
      setHidden: (ids, hidden) => {
        const h = { ...get().hidden };
        ids.forEach((id) => { if (hidden) h[id] = true; else delete h[id]; });
        set({ hidden: h });
      },
      showOnly: (ids) => {
        if (!ids) return set({ hidden: {} });
        const keep = new Set(ids);
        const h: Record<number, boolean> = {};
        get().labels.forEach((_, id) => { if (!keep.has(id)) h[id] = true; });
        set({ hidden: h });
      },
      setVr: (p) => set({ vr: { ...get().vr, ...p } }),
      addBookmark: (b) => set({ bookmarks: [b, ...get().bookmarks] }),
      updateBookmark: (id, p) => set({ bookmarks: get().bookmarks.map((b) => (b.id === id ? { ...b, ...p } : b)) }),
      removeBookmark: (id) => set({ bookmarks: get().bookmarks.filter((b) => b.id !== id) }),
      notify: (msg) => {
        clearTimeout(toastTimer);
        set({ toast: msg });
        toastTimer = setTimeout(() => set({ toast: null }), 2600);
      },
    }),
    {
      name: 'ct-atlas',
      version: 1,
      partialize: (s) => ({
        lang: s.lang,
        bookmarks: s.bookmarks,
        quizHistory: s.quizHistory.slice(-500),
        disclaimerAccepted: s.disclaimerAccepted,
        overlayOpacity: s.overlayOpacity,
      }),
    },
  ),
);

export const labelName = (l: LabelDef | undefined, lang: Lang) => (l ? l.name[lang] || l.name.en : '');

if (import.meta.env.DEV) (window as unknown as { __store: typeof useStore }).__store = useStore;
