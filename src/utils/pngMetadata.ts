import { crc32 } from './zip';

const PNG_SIG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

function hasPngSignature(bytes: Uint8Array): boolean {
  if (bytes.length < 33) return false;
  for (let i = 0; i < PNG_SIG.length; i += 1) {
    if (bytes[i] !== PNG_SIG[i]) return false;
  }
  return true;
}

/**
 * Injects a standard PNG `pHYs` chunk immediately after `IHDR` specifying pixels-per-meter
 * for accurate physical fine-art printing (e.g., 300 DPI -> 11811 px/m).
 */
export function injectPngDpi(pngBytes: Uint8Array, dpi = 300): Uint8Array {
  if (!hasPngSignature(pngBytes)) {
    return pngBytes;
  }

  const ppm = Math.max(1, Math.round(dpi / 0.0254));
  const physChunk = new Uint8Array(21);
  const pdv = new DataView(physChunk.buffer);
  pdv.setUint32(0, 9, false); // payload length = 9 bytes
  physChunk[4] = 0x70; // 'p'
  physChunk[5] = 0x48; // 'H'
  physChunk[6] = 0x59; // 'Y'
  physChunk[7] = 0x73; // 's'
  pdv.setUint32(8, ppm, false);
  pdv.setUint32(12, ppm, false);
  physChunk[16] = 1; // unit = meter
  const chunkCrc = crc32(physChunk.subarray(4, 17));
  pdv.setUint32(17, chunkCrc, false);

  const chunks: Uint8Array[] = [pngBytes.slice(0, 8)];
  let offset = 8;
  let inserted = false;

  while (offset + 12 <= pngBytes.length) {
    const dv = new DataView(pngBytes.buffer, pngBytes.byteOffset + offset, 8);
    const len = dv.getUint32(0, false);
    const type = String.fromCharCode(
      pngBytes[offset + 4],
      pngBytes[offset + 5],
      pngBytes[offset + 6],
      pngBytes[offset + 7],
    );
    const totalChunkLen = 12 + len;
    if (offset + totalChunkLen > pngBytes.length) {
      chunks.push(pngBytes.slice(offset));
      break;
    }

    if (type !== 'pHYs') {
      chunks.push(pngBytes.slice(offset, offset + totalChunkLen));
    }

    if (type === 'IHDR' && !inserted) {
      chunks.push(physChunk);
      inserted = true;
    }

    offset += totalChunkLen;
    if (type === 'IEND') {
      break;
    }
  }

  const totalSize = chunks.reduce((sum, c) => sum + c.length, 0);
  const out = new Uint8Array(totalSize);
  let cursor = 0;
  for (const c of chunks) {
    out.set(c, cursor);
    cursor += c.length;
  }
  return out;
}
