// Decoders for compressed DICOM transfer syntaxes (loaded lazily, only when needed).
// JPEG 2000 → OpenJPEG (wasm), JPEG-LS → CharLS (wasm), JPEG lossless → jpeg-lossless-decoder-js, RLE → built-in.

type WasmDecoder = {
  getEncodedBuffer(n: number): Uint8Array;
  decode(): void;
  getFrameInfo(): { width: number; height: number; bitsPerSample: number; isSigned: boolean; componentCount: number };
  getDecodedBuffer(): Uint8Array;
};

let j2k: Promise<WasmDecoder> | null = null;
let jls: Promise<WasmDecoder> | null = null;

function loadOpenJpeg() {
  j2k ??= (async () => {
    const [{ default: factory }, { default: wasmUrl }] = await Promise.all([
      import('@cornerstonejs/codec-openjpeg/decodewasmjs'),
      import('@cornerstonejs/codec-openjpeg/decodewasm?url'),
    ]);
    const mod = await (factory as (o: object) => Promise<{ J2KDecoder: new () => WasmDecoder }>)({ locateFile: (f: string) => (f.endsWith('.wasm') ? wasmUrl : f) });
    return new mod.J2KDecoder();
  })();
  return j2k;
}

function loadCharls() {
  jls ??= (async () => {
    const [{ default: factory }, { default: wasmUrl }] = await Promise.all([
      import('@cornerstonejs/codec-charls/decodewasmjs'),
      import('@cornerstonejs/codec-charls/decodewasm?url'),
    ]);
    const mod = await (factory as (o: object) => Promise<{ JpegLSDecoder: new () => WasmDecoder }>)({ locateFile: (f: string) => (f.endsWith('.wasm') ? wasmUrl : f) });
    return new mod.JpegLSDecoder();
  })();
  return jls;
}

async function wasmDecode(dec: WasmDecoder, bytes: Uint8Array, signed: boolean): Promise<Int16Array | Uint16Array> {
  dec.getEncodedBuffer(bytes.length).set(bytes);
  dec.decode();
  const info = dec.getFrameInfo();
  const out = dec.getDecodedBuffer();
  const copy = new Uint8Array(out.length);
  copy.set(out);
  if (info.bitsPerSample > 8) return signed || info.isSigned ? new Int16Array(copy.buffer) : new Uint16Array(copy.buffer);
  return Uint16Array.from(copy);
}

function decodeRLE(data: Uint8Array, rows: number, cols: number, signed: boolean): Int16Array | Uint16Array {
  // 16-bit, single sample: two byte-segments (MSB, LSB)
  const dv = new DataView(data.buffer, data.byteOffset, data.byteLength);
  const nSeg = dv.getUint32(0, true);
  const n = rows * cols;
  const out = new Uint8Array(n * 2);
  for (let s = 0; s < nSeg; s++) {
    let p = dv.getUint32((s + 1) * 4, true);
    const end = s + 1 < nSeg ? dv.getUint32((s + 2) * 4, true) : data.length;
    let o = 0;
    const byteIdx = nSeg - 1 - s; // segment 0 holds the most significant byte
    while (o < n && p < end) {
      const c = dv.getInt8(p++);
      if (c >= 0) { for (let i = 0; i <= c && o < n; i++) out[o++ * 2 + byteIdx] = data[p++]; }
      else if (c > -128) { const v = data[p++]; for (let i = 0; i < 1 - c && o < n; i++) out[o++ * 2 + byteIdx] = v; }
    }
  }
  return signed ? new Int16Array(out.buffer) : new Uint16Array(out.buffer);
}

export const COMPRESSED_TS: Record<string, string> = {
  '1.2.840.10008.1.2.4.90': 'JPEG 2000 lossless',
  '1.2.840.10008.1.2.4.91': 'JPEG 2000',
  '1.2.840.10008.1.2.4.80': 'JPEG-LS lossless',
  '1.2.840.10008.1.2.4.81': 'JPEG-LS near-lossless',
  '1.2.840.10008.1.2.4.57': 'JPEG lossless',
  '1.2.840.10008.1.2.4.70': 'JPEG lossless SV1',
  '1.2.840.10008.1.2.5': 'RLE',
};

export async function decodeFrame(ts: string, bytes: Uint8Array, rows: number, cols: number, signed: boolean): Promise<Int16Array | Uint16Array> {
  switch (ts) {
    case '1.2.840.10008.1.2.4.90':
    case '1.2.840.10008.1.2.4.91':
      return wasmDecode(await loadOpenJpeg(), bytes, signed);
    case '1.2.840.10008.1.2.4.80':
    case '1.2.840.10008.1.2.4.81':
      return wasmDecode(await loadCharls(), bytes, signed);
    case '1.2.840.10008.1.2.4.57':
    case '1.2.840.10008.1.2.4.70': {
      const { Decoder } = await import('@cornerstonejs/jpeg-lossless-decoder-js');
      const d = new Decoder();
      const ab = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
      const out = d.decode(ab, 0, ab.byteLength, 2);
      return signed ? new Int16Array(out.buffer, out.byteOffset, rows * cols) : new Uint16Array(out.buffer, out.byteOffset, rows * cols);
    }
    case '1.2.840.10008.1.2.5':
      return decodeRLE(bytes, rows, cols, signed);
    default:
      throw new Error(`Unsupported DICOM transfer syntax ${ts}. Convert to NIfTI with dcm2niix first.`);
  }
}
