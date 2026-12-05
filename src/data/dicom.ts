import dicomParser from 'dicom-parser';
import type { VolumeData, Vec3 } from './volumeTypes';
import { COMPRESSED_TS, decodeFrame } from './codecs';

// Uncompressed transfer syntaxes we can read directly.
const SUPPORTED_TS = new Set([
  '1.2.840.10008.1.2', // implicit VR little endian
  '1.2.840.10008.1.2.1', // explicit VR little endian
  '1.2.840.10008.1.2.1.99', // deflated explicit (parser inflates if pako present) – best effort
]);

interface Slice {
  pos: Vec3;
  rows: number;
  cols: number;
  pixels: Int16Array | Uint16Array;
  slope: number;
  inter: number;
  series: string;
}

/**
 * Build a CT volume from a set of single-frame, 16-bit DICOM files (one series).
 * Supports uncompressed, JPEG 2000, JPEG-LS, JPEG lossless and RLE transfer syntaxes.
 */
export async function parseDicomSeries(files: File[]): Promise<VolumeData> {
  const slices: Slice[] = [];
  let iop: number[] | null = null;
  let pixelSpacing: number[] = [1, 1];
  let skipped = 0;
  for (const f of files) {
    const bytes = new Uint8Array(await f.arrayBuffer());
    let ds: dicomParser.DataSet;
    try {
      ds = dicomParser.parseDicom(bytes);
    } catch {
      skipped++;
      continue;
    }
    if (!ds.elements.x7fe00010) { skipped++; continue; }
    const ts = ds.string('x00020010') || '1.2.840.10008.1.2';
    if (!SUPPORTED_TS.has(ts) && !COMPRESSED_TS[ts]) {
      throw new Error(`DICOM transfer syntax ${ts} is not supported in the browser. Convert to NIfTI with dcm2niix first.`);
    }
    const rows = ds.uint16('x00280010') ?? 0;
    const cols = ds.uint16('x00280011') ?? 0;
    const ipp = (ds.string('x00200032') || '0\\0\\0').split('\\').map(Number) as Vec3;
    const o = (ds.string('x00200037') || '1\\0\\0\\0\\1\\0').split('\\').map(Number);
    iop ??= o;
    const ps = (ds.string('x00280030') || '1\\1').split('\\').map(Number);
    pixelSpacing = ps;
    const pr = ds.uint16('x00280103') ?? 0;
    const el = ds.elements.x7fe00010;
    const n = rows * cols;
    let pixels: Int16Array | Uint16Array;
    if (COMPRESSED_TS[ts]) {
      const frame = el.fragments && el.fragments.length
        ? dicomParser.readEncapsulatedPixelDataFromFragments(ds, el, 0, el.fragments.length)
        : dicomParser.readEncapsulatedImageFrame(ds, el, 0);
      pixels = await decodeFrame(ts, frame, rows, cols, pr === 1);
    } else {
      const buf = bytes.buffer.slice(bytes.byteOffset + el.dataOffset, bytes.byteOffset + el.dataOffset + n * 2);
      pixels = pr === 1 ? new Int16Array(buf) : new Uint16Array(buf);
    }
    slices.push({
      pos: ipp,
      rows,
      cols,
      pixels,
      slope: parseFloat(ds.string('x00281053') || '1') || 1,
      inter: parseFloat(ds.string('x00281052') || '0') || 0,
      series: ds.string('x0020000e') || '',
    });
  }
  if (!slices.length || !iop) throw new Error(`No readable DICOM images found (${skipped} files skipped)`);
  // keep the largest series
  const counts = new Map<string, number>();
  slices.forEach((s) => counts.set(s.series, (counts.get(s.series) || 0) + 1));
  const series = [...counts.entries()].sort((a, b) => b[1] - a[1])[0][0];
  const ser = slices.filter((s) => s.series === series && s.rows === slices[0].rows && s.cols === slices[0].cols);

  const row: Vec3 = [iop[0], iop[1], iop[2]];
  const col: Vec3 = [iop[3], iop[4], iop[5]];
  const normal: Vec3 = [
    row[1] * col[2] - row[2] * col[1],
    row[2] * col[0] - row[0] * col[2],
    row[0] * col[1] - row[1] * col[0],
  ];
  const dist = (p: Vec3) => p[0] * normal[0] + p[1] * normal[1] + p[2] * normal[2];
  ser.sort((a, b) => dist(a.pos) - dist(b.pos));
  const nz = ser.length;
  const sz = nz > 1 ? (dist(ser[nz - 1].pos) - dist(ser[0].pos)) / (nz - 1) : 1;
  const { rows, cols } = ser[0];
  const data = new Int16Array(rows * cols * nz);
  ser.forEach((s, k) => {
    const off = k * rows * cols;
    for (let i = 0; i < rows * cols; i++) {
      let v = Math.round(s.pixels[i] * s.slope + s.inter);
      if (v < -32768) v = -32768; else if (v > 32767) v = 32767;
      data[off + i] = v;
    }
  });
  // DICOM: i runs along the row direction with column spacing PixelSpacing[1]
  return {
    dimensions: [cols, rows, nz],
    spacing: [pixelSpacing[1], pixelSpacing[0], Math.abs(sz) || 1],
    origin: ser[0].pos,
    direction: [...row, ...col, ...normal],
    data,
  };
}
