import * as nifti from 'nifti-reader-js';
import type { VolumeData, Vec3 } from './volumeTypes';

/** Parse a (decompressed) NIfTI-1/2 buffer into a VolumeData in LPS world space. */
export function parseNifti(buf: ArrayBuffer, kind: 'ct' | 'seg'): VolumeData {
  if (!nifti.isNIFTI(buf)) throw new Error('Not a NIfTI file');
  const h = nifti.readHeader(buf);
  if (!h) throw new Error('Cannot read NIfTI header');
  const img = nifti.readImage(h, buf);
  const nx = h.dims[1], ny = h.dims[2], nz = Math.max(1, h.dims[3]);
  const n = nx * ny * nz;
  const src = typedView(img, h.datatypeCode, h.littleEndian, n);
  let slope = h.scl_slope, inter = h.scl_inter;
  if (!slope || !isFinite(slope)) { slope = 1; inter = 0; }
  if (!isFinite(inter)) inter = 0;

  let data: Int16Array | Uint8Array;
  if (kind === 'seg') {
    data = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
      const v = Math.round(src[i]);
      if (v > 255) throw new Error('Label values above 255 are not supported');
      data[i] = v < 0 ? 0 : v;
    }
  } else {
    data = new Int16Array(n);
    for (let i = 0; i < n; i++) {
      let v = Math.round(src[i] * slope + inter);
      if (v < -32768) v = -32768; else if (v > 32767) v = 32767;
      data[i] = v;
    }
  }

  // RAS affine (voxel → mm). nifti-reader-js picks sform, then qform, then pixdim.
  const A = h.affine as number[][];
  // LPS = diag(-1,-1,1) * RAS
  const M = [
    [-A[0][0], -A[0][1], -A[0][2], -A[0][3]],
    [-A[1][0], -A[1][1], -A[1][2], -A[1][3]],
    [A[2][0], A[2][1], A[2][2], A[2][3]],
  ];
  const spacing: number[] = [];
  const direction: number[] = [];
  for (let c = 0; c < 3; c++) {
    const col = [M[0][c], M[1][c], M[2][c]];
    let len = Math.hypot(col[0], col[1], col[2]);
    if (!len) len = Math.abs(h.pixDims[c + 1]) || 1;
    spacing.push(len);
    direction.push(col[0] / len, col[1] / len, col[2] / len);
  }
  return {
    dimensions: [nx, ny, nz],
    spacing: spacing as Vec3,
    origin: [M[0][3], M[1][3], M[2][3]],
    direction,
    data,
  };
}

function typedView(img: ArrayBuffer, code: number, little: boolean, n: number): ArrayLike<number> {
  const systemLittle = new Uint8Array(new Uint16Array([1]).buffer)[0] === 1;
  if (little !== systemLittle) {
    // byte-swap into a fresh buffer
    const size = bytesPer(code);
    const b = new Uint8Array(img.slice(0));
    for (let i = 0; i < b.length; i += size) b.subarray(i, i + size).reverse();
    img = b.buffer;
  }
  switch (code) {
    case nifti.NIFTI1.TYPE_UINT8: return new Uint8Array(img, 0, n);
    case nifti.NIFTI1.TYPE_INT8: return new Int8Array(img, 0, n);
    case nifti.NIFTI1.TYPE_INT16: return new Int16Array(img, 0, n);
    case nifti.NIFTI1.TYPE_UINT16: return new Uint16Array(img, 0, n);
    case nifti.NIFTI1.TYPE_INT32: return new Int32Array(img, 0, n);
    case nifti.NIFTI1.TYPE_UINT32: return new Uint32Array(img, 0, n);
    case nifti.NIFTI1.TYPE_FLOAT32: return new Float32Array(img, 0, n);
    case nifti.NIFTI1.TYPE_FLOAT64: return new Float64Array(img, 0, n);
    default: throw new Error('Unsupported NIfTI datatype ' + code);
  }
}

function bytesPer(code: number) {
  switch (code) {
    case nifti.NIFTI1.TYPE_UINT8: case nifti.NIFTI1.TYPE_INT8: return 1;
    case nifti.NIFTI1.TYPE_INT16: case nifti.NIFTI1.TYPE_UINT16: return 2;
    case nifti.NIFTI1.TYPE_FLOAT64: return 8;
    default: return 4;
  }
}
