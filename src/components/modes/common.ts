import type { LoadedLevel, Vec3 } from '../../data/volumeTypes';
import type { LabelDef } from '../../data/catalog';

export function shuffle<T>(a: T[]): T[] {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}

/** A random voxel inside a structure, preferring voxels away from its border (more recognisable). */
export function randomVoxel(level: LoadedLevel, id: number): Vec3 | null {
  const s = level.stats[id];
  const seg = level.seg;
  if (!s || !seg) return null;
  const [nx, ny] = seg.dimensions;
  const d = seg.data as Uint8Array;
  let chosen: Vec3 | null = null;
  let seen = 0;
  for (let k = s.bboxMin[2]; k <= s.bboxMax[2]; k++) {
    for (let j = s.bboxMin[1]; j <= s.bboxMax[1]; j++) {
      for (let i = s.bboxMin[0]; i <= s.bboxMax[0]; i++) {
        const p = i + j * nx + k * nx * ny;
        if (d[p] !== id) continue;
        // interior test (6-neighbourhood)
        if (d[p - 1] !== id || d[p + 1] !== id || d[p - nx] !== id || d[p + nx] !== id) continue;
        seen++;
        if (Math.random() * seen < 1) chosen = [i, j, k];
      }
    }
  }
  return chosen ?? s.anchor;
}

export function presentLabels(level: LoadedLevel, labels: Map<number, LabelDef>, system: string, minVoxels = 30) {
  return [...labels.values()].filter((l) => {
    const s = level.stats[l.id];
    return s && s.voxels >= minVoxels && (system === 'all' || l.system === system);
  });
}
