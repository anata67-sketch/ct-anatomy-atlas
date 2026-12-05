import type { Vec3, VolumeData } from './volumeTypes';

/** voxel (ijk, may be fractional) → LPS world (mm) */
export function ijkToWorld(v: VolumeData, ijk: Vec3): Vec3 {
  const { origin: o, spacing: s, direction: d } = v;
  const a = ijk[0] * s[0], b = ijk[1] * s[1], c = ijk[2] * s[2];
  return [
    o[0] + d[0] * a + d[3] * b + d[6] * c,
    o[1] + d[1] * a + d[4] * b + d[7] * c,
    o[2] + d[2] * a + d[5] * b + d[8] * c,
  ];
}

/** LPS world → continuous voxel index (direction matrix is orthonormal, so inverse = transpose) */
export function worldToIjk(v: VolumeData, w: Vec3): Vec3 {
  const { origin: o, spacing: s, direction: d } = v;
  const x = w[0] - o[0], y = w[1] - o[1], z = w[2] - o[2];
  return [
    (d[0] * x + d[1] * y + d[2] * z) / s[0],
    (d[3] * x + d[4] * y + d[5] * z) / s[1],
    (d[6] * x + d[7] * y + d[8] * z) / s[2],
  ];
}

export function sampleAt(v: VolumeData | null | undefined, w: Vec3): number | null {
  if (!v) return null;
  const [fi, fj, fk] = worldToIjk(v, w);
  const i = Math.round(fi), j = Math.round(fj), k = Math.round(fk);
  const [nx, ny, nz] = v.dimensions;
  if (i < 0 || j < 0 || k < 0 || i >= nx || j >= ny || k >= nz) return null;
  return v.data[i + j * nx + k * nx * ny];
}

/**
 * For displaying an axial slice in radiological convention (patient left on screen right,
 * anterior up) find which voxel axes map to screen x/y and whether they are flipped.
 * Works for volumes stored close to an axis-aligned orientation.
 */
export function axialMapping(v: VolumeData) {
  const d = v.direction;
  const axes = [0, 1, 2].map((a) => [d[a * 3], d[a * 3 + 1], d[a * 3 + 2]]);
  const pick = (comp: number) => {
    let best = 0, bestVal = 0;
    axes.forEach((ax, idx) => { if (Math.abs(ax[comp]) > Math.abs(bestVal)) { bestVal = ax[comp]; best = idx; } });
    return { axis: best, flip: bestVal < 0 };
  };
  // screen +x = patient left = +L (LPS x), screen +y = posterior = +P (LPS y), slice = S
  return { x: pick(0), y: pick(1), z: pick(2) };
}

export const add3 = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub3 = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const scale3 = (a: Vec3, s: number): Vec3 => [a[0] * s, a[1] * s, a[2] * s];
export const dot3 = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
