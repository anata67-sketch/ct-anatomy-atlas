export type Vec3 = [number, number, number];

/** A volume on a regular grid. Voxel (i,j,k) is stored at i + j*nx + k*nx*ny. */
export interface VolumeData {
  dimensions: Vec3;
  spacing: Vec3;
  /** LPS world position (mm) of voxel (0,0,0) centre – Cornerstone/DICOM convention */
  origin: Vec3;
  /** Direction cosines of the i, j and k axes in LPS, flattened [i(3), j(3), k(3)] */
  direction: number[];
  data: Int16Array | Uint8Array | Float32Array;
}

export interface LabelStat {
  id: number;
  voxels: number;
  volumeMl: number;
  /** voxel inside the structure closest to its centroid (ijk) */
  anchor: Vec3;
  centroid: Vec3;
  bboxMin: Vec3;
  bboxMax: Vec3;
  /** axial slice index (k) with the largest cross-section */
  bestSlice: number;
}

export interface LoadedLevel {
  ct: VolumeData;
  seg: VolumeData | null;
  stats: Record<number, LabelStat>;
  name: string;
}

export type WorkerRequest =
  | { type: 'load'; reqId: number; ctUrl: string; segUrl?: string; name: string }
  | { type: 'files'; reqId: number; ctFiles: File[]; segFile?: File; name: string };

export type WorkerResponse =
  | { type: 'progress'; reqId: number; loaded: number; total: number; stage: string }
  | { type: 'done'; reqId: number; level: LoadedLevel }
  | { type: 'error'; reqId: number; message: string };
