export type Lang = 'th' | 'en';
export type I18nText = { en: string; th: string };

export interface LabelDef {
  id: number;
  key: string;
  name: I18nText;
  system: string;
  color: string;
  description: I18nText;
}

export interface SystemDef { id: string; en: string; th: string }

export interface LabelSet {
  name: string;
  source?: string;
  systems: SystemDef[];
  labels: LabelDef[];
}

export interface CaseLevel { name: string; ct: string; seg?: string; bytes?: number }

export interface ReferenceImage {
  /** image url relative to case.json */
  url: string;
  /** axial slice range (k, inclusive) of this case the image corresponds to */
  sliceRange: [number, number];
  title: I18nText;
  /** license and attribution are required – only include images you are allowed to use */
  license: string;
  attribution: string;
}

export interface CaseManifest {
  id: string;
  title: I18nText;
  description?: I18nText;
  modality?: string;
  dimensions?: number[];
  spacing?: number[];
  levels: CaseLevel[];
  labelsPresent?: number[];
  source?: string;
  license?: string;
  references?: ReferenceImage[];
}

export interface TourStep {
  title: I18nText;
  text: I18nText;
  /** label key to centre on (its anchor voxel) */
  focus?: string;
  /** keys to highlight; others dimmed */
  highlight?: string[];
  /** restrict visible structures to these keys (omit = all) */
  show?: string[];
  window?: string;
  view?: 'axial' | 'coronal' | 'sagittal';
}

export interface TourDef { id: string; title: I18nText; summary: I18nText; steps: TourStep[] }

export interface DatasetEntry {
  id: string;
  name: I18nText;
  labels: string;
  tours?: string;
  cases: { id: string; title: I18nText; manifest: string }[];
}

export interface Catalog { datasets: DatasetEntry[] }

const base = import.meta.env.BASE_URL;
export const assetUrl = (p: string) => new URL(base + p.replace(/^\//, ''), location.href).href;

export async function fetchJson<T>(url: string): Promise<T> {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`HTTP ${r.status} ${url}`);
  return r.json() as Promise<T>;
}

export const loadCatalog = () => fetchJson<Catalog>(assetUrl('datasets/index.json'));
