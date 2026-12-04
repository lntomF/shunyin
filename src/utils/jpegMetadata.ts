import {
  buildAdobeRgbApp2Segment,
  buildDisplayP3App2Segment,
  wrapRawIccToApp2Segments,
} from './iccProfile';
import type { ExifData, ExportColorProfile } from '../types/app';

export { buildDisplayP3App2Segment };

const encoder = new TextEncoder();

export function buildJfifApp0Segment(dpi = 300): Uint8Array {
  const safeDpi = Math.max(1, Math.min(65535, Math.round(dpi)));
  const seg = new Uint8Array(18);
  seg[0] = 0xff;
  seg[1] = 0xe0;
  seg[2] = 0x00;
  seg[3] = 0x10; // length 16
  seg.set([0x4a, 0x46, 0x49, 0x46, 0x00], 4); // 'JFIF\0'
  seg[9] = 1; // major version 1.01
  seg[10] = 1;
  seg[11] = 1; // units: 1 = dots per inch
  seg[12] = (safeDpi >> 8) & 0xff;
  seg[13] = safeDpi & 0xff;
  seg[14] = (safeDpi >> 8) & 0xff;
  seg[15] = safeDpi & 0xff;
  seg[16] = 0;
  seg[17] = 0;
  return seg;
}

function writeUint16BE(buf: number[], val: number) {
  buf.push((val >> 8) & 0xff, val & 0xff);
}

function writeUint32BE(buf: number[], val: number) {
  buf.push((val >>> 24) & 0xff, (val >>> 16) & 0xff, (val >>> 8) & 0xff, val & 0xff);
}

function writeInt32BE(buf: number[], val: number) {
  writeUint32BE(buf, val >>> 0);
}

function toFixed16_16(val: number): number {
  return Math.round(val * 65536);
}

function parseApertureNumber(value: string): number | null {
  const match = value.match(/(\d+(?:\.\d+)?)/);
  if (!match) return null;
  const n = Number(match[1]);
  return Number.isFinite(n) && n > 0 ? n : null;
}

function parseShutterFraction(value: string): [number, number] | null {
  const trimmed = value.trim().replace(/s$/i, '');
  const fracMatch = trimmed.match(/^(\d+)\s*\/\s*(\d+)$/);
  if (fracMatch) {
    const num = Number(fracMatch[1]);
    const den = Number(fracMatch[2]);
    if (num > 0 && den > 0) return [num, den];
  }
  const dec = Number(trimmed);
  if (Number.isFinite(dec) && dec > 0) {
    return [Math.round(dec * 1000), 1000];
  }
  return null;
}

function parseIsoNumber(value: string): number | null {
  const match = value.match(/(\d+)/);
  if (!match) return null;
  const n = Number(match[1]);
  return Number.isFinite(n) && n > 0 ? n : null;
}

function parseFocalNumber(value: string): number | null {
  const match = value.match(/(\d+(?:\.\d+)?)/);
  if (!match) return null;
  const n = Number(match[1]);
  return Number.isFinite(n) && n > 0 ? n : null;
}

function toExifDateTime(value: string): string | null {
  const match = value.trim().match(/^(\d{4})[.:-](\d{2})[.:-](\d{2})(?:\s+(\d{2}):(\d{2})(?::(\d{2}))?)?/);
  if (!match) return null;
  const hh = match[4] ?? '12';
  const mm = match[5] ?? '00';
  const ss = match[6] ?? '00';
  return `${match[1]}:${match[2]}:${match[3]} ${hh}:${mm}:${ss}`;
}

/**
 * Builds a clean big-endian TIFF/EXIF APP1 JPEG segment containing optical + copyright tags
 * and strictly ZERO GPS IFD (0x8825).
 */
export function buildCleanExifApp1(
  exifData: ExifData,
  signatureText: string,
  colorSpaceTag: 1 | 65535 = 65535,
  dpi = 300,
): Uint8Array {
  interface IfdEntry {
    tag: number;
    type: number; // 2=ASCII, 3=SHORT, 4=LONG, 5=RATIONAL
    count: number;
    inlineOrPayload: Uint8Array;
  }

  const asciiEntry = (tag: number, text: string): IfdEntry => {
    const raw = encoder.encode(`${text}\0`);
    return { tag, type: 2, count: raw.length, inlineOrPayload: raw };
  };

  const shortEntry = (tag: number, val: number): IfdEntry => ({
    tag,
    type: 3,
    count: 1,
    inlineOrPayload: new Uint8Array([(val >> 8) & 0xff, val & 0xff, 0, 0]),
  });

  const longEntry = (tag: number, val: number): IfdEntry => ({
    tag,
    type: 4,
    count: 1,
    inlineOrPayload: new Uint8Array([(val >>> 24) & 0xff, (val >>> 16) & 0xff, (val >>> 8) & 0xff, val & 0xff]),
  });

  const rationalEntry = (tag: number, num: number, den: number): IfdEntry => {
    const buf = new Uint8Array(8);
    const dv = new DataView(buf.buffer);
    dv.setUint32(0, Math.round(num), false);
    dv.setUint32(4, Math.round(den), false);
    return { tag, type: 5, count: 1, inlineOrPayload: buf };
  };

  const exifEntries: IfdEntry[] = [];
  const shutter = parseShutterFraction(exifData.shutter);
  if (shutter) exifEntries.push(rationalEntry(0x829a, shutter[0], shutter[1]));

  const aperture = parseApertureNumber(exifData.aperture);
  if (aperture) exifEntries.push(rationalEntry(0x829d, Math.round(aperture * 10), 10));

  const iso = parseIsoNumber(exifData.iso);
  if (iso) exifEntries.push(shortEntry(0x8827, iso));

  const captureDt = toExifDateTime(exifData.captureDate);
  if (captureDt) exifEntries.push(asciiEntry(0x9003, captureDt));

  const focal = parseFocalNumber(exifData.focalLength);
  if (focal) exifEntries.push(rationalEntry(0x920a, Math.round(focal * 10), 10));

  exifEntries.push(shortEntry(0xa001, colorSpaceTag));

  if (exifData.lens.trim()) {
    exifEntries.push(asciiEntry(0xa434, exifData.lens.trim()));
  }

  exifEntries.sort((a, b) => a.tag - b.tag);

  const ifd0Entries: IfdEntry[] = [
    rationalEntry(0x011a, Math.max(1, Math.round(dpi)), 1), // XResolution
    rationalEntry(0x011b, Math.max(1, Math.round(dpi)), 1), // YResolution
    shortEntry(0x0128, 2), // ResolutionUnit = inches
  ];
  if (exifData.cameraBody.trim()) {
    ifd0Entries.push(asciiEntry(0x0110, exifData.cameraBody.trim()));
  }
  ifd0Entries.push(asciiEntry(0x0131, 'SHUNYIN Local Darkroom'));

  const artist = signatureText.trim();
  if (artist) {
    ifd0Entries.push(asciiEntry(0x013b, artist));
    ifd0Entries.push(asciiEntry(0x8298, `Copyright ${artist}`));
  }

  // Placeholder for ExifIFD pointer (0x8769)
  const exifPointerIdx = ifd0Entries.length;
  ifd0Entries.push(longEntry(0x8769, 0));
  ifd0Entries.sort((a, b) => a.tag - b.tag);

  // Compute TIFF layout starting from offset 0 (after 'Exif\0\0')
  const tiff: number[] = [0x4d, 0x4d, 0x00, 0x2a, 0x00, 0x00, 0x00, 0x08];
  const ifd0Size = 2 + ifd0Entries.length * 12 + 4;
  let dataCursor = 8 + ifd0Size;

  const ifd0DataBlocks: Uint8Array[] = [];
  const encodedIfd0: number[] = [];
  writeUint16BE(encodedIfd0, ifd0Entries.length);

  // Reserve slot for ExifIFD offset update later
  let exifPtrPatchOffset = -1;

  for (const entry of ifd0Entries) {
    writeUint16BE(encodedIfd0, entry.tag);
    writeUint16BE(encodedIfd0, entry.type);
    writeUint32BE(encodedIfd0, entry.count);

    if (entry.tag === 0x8769) {
      exifPtrPatchOffset = 8 + encodedIfd0.length;
      writeUint32BE(encodedIfd0, 0);
      continue;
    }

    const byteLen = entry.inlineOrPayload.length;
    if (byteLen <= 4) {
      for (let i = 0; i < 4; i += 1) {
        encodedIfd0.push(entry.inlineOrPayload[i] ?? 0);
      }
    } else {
      writeUint32BE(encodedIfd0, dataCursor);
      ifd0DataBlocks.push(entry.inlineOrPayload);
      dataCursor += byteLen;
    }
  }
  writeUint32BE(encodedIfd0, 0); // next IFD = 0

  tiff.push(...encodedIfd0);
  for (const block of ifd0DataBlocks) {
    for (const b of block) tiff.push(b);
  }

  // ExifIFD starts at dataCursor
  const exifIfdOffset = tiff.length;
  void exifPointerIdx;
  if (exifPtrPatchOffset >= 0) {
    tiff[exifPtrPatchOffset] = (exifIfdOffset >>> 24) & 0xff;
    tiff[exifPtrPatchOffset + 1] = (exifIfdOffset >>> 16) & 0xff;
    tiff[exifPtrPatchOffset + 2] = (exifIfdOffset >>> 8) & 0xff;
    tiff[exifPtrPatchOffset + 3] = exifIfdOffset & 0xff;
  }

  const exifIfdSize = 2 + exifEntries.length * 12 + 4;
  let exifDataCursor = exifIfdOffset + exifIfdSize;
  const exifDataBlocks: Uint8Array[] = [];
  const encodedExifIfd: number[] = [];
  writeUint16BE(encodedExifIfd, exifEntries.length);

  for (const entry of exifEntries) {
    writeUint16BE(encodedExifIfd, entry.tag);
    writeUint16BE(encodedExifIfd, entry.type);
    writeUint32BE(encodedExifIfd, entry.count);
    const byteLen = entry.inlineOrPayload.length;
    if (byteLen <= 4) {
      for (let i = 0; i < 4; i += 1) {
        encodedExifIfd.push(entry.inlineOrPayload[i] ?? 0);
      }
    } else {
      writeUint32BE(encodedExifIfd, exifDataCursor);
      exifDataBlocks.push(entry.inlineOrPayload);
      exifDataCursor += byteLen;
    }
  }
  writeUint32BE(encodedExifIfd, 0);

  tiff.push(...encodedExifIfd);
  for (const block of exifDataBlocks) {
    for (const b of block) tiff.push(b);
  }

  const payload = [0x45, 0x78, 0x69, 0x66, 0x00, 0x00, ...tiff];
  const segmentLen = payload.length + 2;
  const seg = new Uint8Array(2 + segmentLen);
  seg[0] = 0xff;
  seg[1] = 0xe1;
  seg[2] = (segmentLen >> 8) & 0xff;
  seg[3] = segmentLen & 0xff;
  seg.set(payload, 4);
  return seg;
}

/**
 * Strips any prior APP0..APP15 metadata (ensuring zero GPS leakage) and inserts
 * clean JFIF DPI header + EXIF + ICC segments according to export policies.
 */
export function injectJpegMetadata(
  jpegBytes: Uint8Array,
  options: {
    exifData: ExifData;
    signatureText: string;
    includeExif: boolean;
    includeDisplayP3Icc?: boolean;
    colorProfile?: ExportColorProfile;
    sourceIccRaw?: Uint8Array | null;
    dpi?: number;
  },
): Uint8Array {
  if (jpegBytes.length < 4 || jpegBytes[0] !== 0xff || jpegBytes[1] !== 0xd8) {
    return jpegBytes;
  }

  const effectiveDpi = Math.max(1, Math.round(options.dpi ?? 300));
  const effectiveProfile: ExportColorProfile =
    options.colorProfile ?? (options.includeDisplayP3Icc ? 'display-p3' : 'srgb');

  const outChunks: Uint8Array[] = [jpegBytes.slice(0, 2)]; // SOI
  let inserted = false;

  const insertSegments = () => {
    if (inserted) return;
    inserted = true;
    outChunks.push(buildJfifApp0Segment(effectiveDpi));

    if (options.includeExif) {
      outChunks.push(
        buildCleanExifApp1(
          options.exifData,
          options.signatureText,
          effectiveProfile === 'srgb' ? 1 : 65535,
          effectiveDpi,
        ),
      );
    }

    if (effectiveProfile === 'display-p3') {
      outChunks.push(buildDisplayP3App2Segment());
    } else if (effectiveProfile === 'adobe-rgb') {
      if (options.sourceIccRaw && options.sourceIccRaw.length >= 128) {
        outChunks.push(...wrapRawIccToApp2Segments(options.sourceIccRaw));
      } else {
        outChunks.push(buildAdobeRgbApp2Segment());
      }
    }
  };

  let offset = 2;
  while (offset + 1 < jpegBytes.length) {
    if (jpegBytes[offset] !== 0xff) {
      insertSegments();
      outChunks.push(jpegBytes.slice(offset));
      break;
    }

    const marker = jpegBytes[offset + 1];
    if (marker === 0xda) {
      insertSegments();
      outChunks.push(jpegBytes.slice(offset));
      break;
    }
    if (marker === 0xd9) {
      insertSegments();
      outChunks.push(jpegBytes.slice(offset));
      break;
    }

    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      outChunks.push(jpegBytes.slice(offset, offset + 2));
      offset += 2;
      continue;
    }

    if (offset + 4 > jpegBytes.length) {
      insertSegments();
      outChunks.push(jpegBytes.slice(offset));
      break;
    }

    const segLen = (jpegBytes[offset + 2] << 8) | jpegBytes[offset + 3];
    const segEnd = offset + 2 + segLen;
    if (segLen < 2 || segEnd > jpegBytes.length) {
      insertSegments();
      outChunks.push(jpegBytes.slice(offset));
      break;
    }

    // Replace APP0..APP15 with fresh clean JFIF DPI + EXIF + ICC segments
    if (marker >= 0xe0 && marker <= 0xef) {
      offset = segEnd;
      continue;
    }

    insertSegments();
    outChunks.push(jpegBytes.slice(offset, segEnd));
    offset = segEnd;
  }

  const totalLen = outChunks.reduce((sum, chunk) => sum + chunk.length, 0);
  const result = new Uint8Array(totalLen);
  let cursor = 0;
  for (const chunk of outChunks) {
    result.set(chunk, cursor);
    cursor += chunk.length;
  }
  return result;
}
