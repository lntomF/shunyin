import type { ExifData } from '../types/app';

const encoder = new TextEncoder();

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

  const ifd0Entries: IfdEntry[] = [];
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
 * Generates a valid ICC v2 Display P3 profile (D50 PCS, Display P3 primaries, sRGB TRC)
 * packaged as a JPEG APP2 segment.
 */
export function buildDisplayP3App2Segment(): Uint8Array {
  const tags: Array<{ sig: string; data: Uint8Array }> = [];

  const makeTextTag = (text: string): Uint8Array => {
    const ascii = encoder.encode(text);
    const out = new Uint8Array(12 + ascii.length + 1);
    out.set(encoder.encode('desc'), 0);
    // reserved 4 bytes = 0
    const dv = new DataView(out.buffer);
    dv.setUint32(8, ascii.length + 1, false);
    out.set(ascii, 12);
    return out;
  };

  const makeXyzTag = (x: number, y: number, z: number): Uint8Array => {
    const out = new Uint8Array(20);
    out.set(encoder.encode('XYZ '), 0);
    const dv = new DataView(out.buffer);
    dv.setInt32(8, toFixed16_16(x), false);
    dv.setInt32(12, toFixed16_16(y), false);
    dv.setInt32(16, toFixed16_16(z), false);
    return out;
  };

  // Standard 256-entry sRGB parametric curve table (shared by Display P3)
  const makeSrgbTrcTag = (): Uint8Array => {
    const count = 256;
    const out = new Uint8Array(12 + count * 2);
    out.set(encoder.encode('curv'), 0);
    const dv = new DataView(out.buffer);
    dv.setUint32(8, count, false);
    for (let i = 0; i < count; i += 1) {
      const s = i / (count - 1);
      const lin = s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
      dv.setUint16(12 + i * 2, Math.round(lin * 65535), false);
    }
    return out;
  };

  const trc = makeSrgbTrcTag();

  // Display P3 D50-adapted primaries
  tags.push({ sig: 'desc', data: makeTextTag('Display P3') });
  tags.push({ sig: 'cprt', data: makeTextTag('SHUNYIN Display P3') });
  tags.push({ sig: 'wtpt', data: makeXyzTag(0.95045, 1.0, 1.08905) });
  tags.push({ sig: 'rXYZ', data: makeXyzTag(0.51512, 0.2412, -0.00105) });
  tags.push({ sig: 'gXYZ', data: makeXyzTag(0.29198, 0.69225, 0.04189) });
  tags.push({ sig: 'bXYZ', data: makeXyzTag(0.1571, 0.06657, 0.78407) });
  tags.push({ sig: 'rTRC', data: trc });
  tags.push({ sig: 'gTRC', data: trc });
  tags.push({ sig: 'bTRC', data: trc });

  const headerSize = 128;
  const tagTableSize = 4 + tags.length * 12;
  let offset = headerSize + tagTableSize;
  const tagOffsets: number[] = [];
  for (const t of tags) {
    tagOffsets.push(offset);
    const padded = Math.ceil(t.data.length / 4) * 4;
    offset += padded;
  }

  const profileSize = offset;
  const icc = new Uint8Array(profileSize);
  const dv = new DataView(icc.buffer);
  dv.setUint32(0, profileSize, false);
  icc.set(encoder.encode('APPL'), 4);
  dv.setUint32(8, 0x02100000, false); // v2.1.0
  icc.set(encoder.encode('mntrRGB XYZ '), 12);
  dv.setUint32(36, 0x61637370, false); // 'acsp'
  icc.set(encoder.encode('APPL'), 40);
  dv.setInt32(68, toFixed16_16(0.9642), false);
  dv.setInt32(72, toFixed16_16(1.0), false);
  dv.setInt32(76, toFixed16_16(0.8249), false);

  dv.setUint32(128, tags.length, false);
  tags.forEach((t, idx) => {
    const base = 132 + idx * 12;
    icc.set(encoder.encode(t.sig), base);
    dv.setUint32(base + 4, tagOffsets[idx], false);
    dv.setUint32(base + 8, t.data.length, false);
    icc.set(t.data, tagOffsets[idx]);
  });

  // Wrap in APP2 ICC_PROFILE chunk (single chunk since < 64KB)
  const chunkHeader = encoder.encode('ICC_PROFILE\0');
  const segLen = 2 + chunkHeader.length + 2 + icc.length;
  const seg = new Uint8Array(2 + segLen);
  seg[0] = 0xff;
  seg[1] = 0xe2;
  seg[2] = (segLen >> 8) & 0xff;
  seg[3] = segLen & 0xff;
  seg.set(chunkHeader, 4);
  seg[4 + chunkHeader.length] = 1; // seq 1
  seg[5 + chunkHeader.length] = 1; // total 1
  seg.set(icc, 6 + chunkHeader.length);
  return seg;
}

/**
 * Strips any prior APP1..APP15 metadata (ensuring zero GPS leakage) and inserts
 * clean EXIF + Display P3 ICC segments according to export policies.
 */
export function injectJpegMetadata(
  jpegBytes: Uint8Array,
  options: {
    exifData: ExifData;
    signatureText: string;
    includeExif: boolean;
    includeDisplayP3Icc: boolean;
  },
): Uint8Array {
  if (jpegBytes.length < 4 || jpegBytes[0] !== 0xff || jpegBytes[1] !== 0xd8) {
    return jpegBytes;
  }

  const outChunks: Uint8Array[] = [jpegBytes.slice(0, 2)]; // SOI
  let inserted = false;

  const insertSegments = () => {
    if (inserted) return;
    inserted = true;
    if (options.includeExif) {
      outChunks.push(
        buildCleanExifApp1(
          options.exifData,
          options.signatureText,
          options.includeDisplayP3Icc ? 65535 : 1,
        ),
      );
    }
    if (options.includeDisplayP3Icc) {
      outChunks.push(buildDisplayP3App2Segment());
    }
  };

  let offset = 2;
  while (offset + 1 < jpegBytes.length) {
    if (jpegBytes[offset] !== 0xff) {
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
      outChunks.push(jpegBytes.slice(offset));
      break;
    }

    const segLen = (jpegBytes[offset + 2] << 8) | jpegBytes[offset + 3];
    const segEnd = offset + 2 + segLen;
    if (segLen < 2 || segEnd > jpegBytes.length) {
      outChunks.push(jpegBytes.slice(offset));
      break;
    }

    // Keep APP0 (JFIF), skip APP1..APP15 to strip any residual EXIF/GPS/XMP/ICC
    if (marker >= 0xe1 && marker <= 0xef) {
      offset = segEnd;
      continue;
    }

    outChunks.push(jpegBytes.slice(offset, segEnd));
    if (marker === 0xe0) {
      insertSegments();
    }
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
