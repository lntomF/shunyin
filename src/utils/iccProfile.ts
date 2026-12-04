const encoder = new TextEncoder();

function toFixed16_16(val: number): number {
  return Math.round(val * 65536);
}

function makeTextTag(text: string): Uint8Array {
  const ascii = encoder.encode(text);
  const out = new Uint8Array(12 + ascii.length + 1);
  out.set(encoder.encode('desc'), 0);
  const dv = new DataView(out.buffer);
  dv.setUint32(8, ascii.length + 1, false);
  out.set(ascii, 12);
  return out;
}

function makeXyzTag(x: number, y: number, z: number): Uint8Array {
  const out = new Uint8Array(20);
  out.set(encoder.encode('XYZ '), 0);
  const dv = new DataView(out.buffer);
  dv.setInt32(8, toFixed16_16(x), false);
  dv.setInt32(12, toFixed16_16(y), false);
  dv.setInt32(16, toFixed16_16(z), false);
  return out;
}

function makeSrgbTrcTag(): Uint8Array {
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
}

function makeGammaTrcTag(gamma: number): Uint8Array {
  const count = 256;
  const out = new Uint8Array(12 + count * 2);
  out.set(encoder.encode('curv'), 0);
  const dv = new DataView(out.buffer);
  dv.setUint32(8, count, false);
  for (let i = 0; i < count; i += 1) {
    const s = i / (count - 1);
    const lin = Math.pow(s, gamma);
    dv.setUint16(12 + i * 2, Math.round(lin * 65535), false);
  }
  return out;
}

function buildRgbMatrixIccProfile(opts: {
  description: string;
  copyright: string;
  rXyz: [number, number, number];
  gXyz: [number, number, number];
  bXyz: [number, number, number];
  trcTag: Uint8Array;
}): Uint8Array {
  const tags: Array<{ sig: string; data: Uint8Array }> = [
    { sig: 'desc', data: makeTextTag(opts.description) },
    { sig: 'cprt', data: makeTextTag(opts.copyright) },
    { sig: 'wtpt', data: makeXyzTag(0.95045, 1.0, 1.08905) },
    { sig: 'rXYZ', data: makeXyzTag(...opts.rXyz) },
    { sig: 'gXYZ', data: makeXyzTag(...opts.gXyz) },
    { sig: 'bXYZ', data: makeXyzTag(...opts.bXyz) },
    { sig: 'rTRC', data: opts.trcTag },
    { sig: 'gTRC', data: opts.trcTag },
    { sig: 'bTRC', data: opts.trcTag },
  ];

  const headerSize = 128;
  const tagTableSize = 4 + tags.length * 12;
  let offset = headerSize + tagTableSize;
  const tagOffsets: number[] = [];
  for (const t of tags) {
    tagOffsets.push(offset);
    offset += Math.ceil(t.data.length / 4) * 4;
  }

  const profileSize = offset;
  const icc = new Uint8Array(profileSize);
  const dv = new DataView(icc.buffer);
  dv.setUint32(0, profileSize, false);
  icc.set(encoder.encode('APPL'), 4);
  dv.setUint32(8, 0x02100000, false); // ICC v2.1.0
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

  return icc;
}

/**
 * Wraps any raw ICC profile binary into one or more JPEG APP2 ICC_PROFILE chunks.
 */
export function wrapRawIccToApp2Segments(rawIcc: Uint8Array): Uint8Array[] {
  const chunkHeader = encoder.encode('ICC_PROFILE\0');
  // Max JPEG segment payload is 65535 - 2 length - 12 header - 2 seq/total = 65519
  const maxChunkBytes = 65519;
  const totalChunks = Math.max(1, Math.ceil(rawIcc.length / maxChunkBytes));
  const segments: Uint8Array[] = [];

  for (let i = 0; i < totalChunks; i += 1) {
    const start = i * maxChunkBytes;
    const end = Math.min(rawIcc.length, start + maxChunkBytes);
    const slice = rawIcc.subarray(start, end);
    const segLen = 2 + chunkHeader.length + 2 + slice.length;
    const seg = new Uint8Array(2 + segLen);
    seg[0] = 0xff;
    seg[1] = 0xe2;
    seg[2] = (segLen >> 8) & 0xff;
    seg[3] = segLen & 0xff;
    seg.set(chunkHeader, 4);
    seg[4 + chunkHeader.length] = i + 1;
    seg[5 + chunkHeader.length] = totalChunks;
    seg.set(slice, 6 + chunkHeader.length);
    segments.push(seg);
  }

  return segments;
}

/**
 * Generates a valid ICC v2 Display P3 profile packaged as a JPEG APP2 segment.
 */
export function buildDisplayP3App2Segment(): Uint8Array {
  const icc = buildRgbMatrixIccProfile({
    description: 'Display P3',
    copyright: 'SHUNYIN Display P3',
    rXyz: [0.51512, 0.2412, -0.00105],
    gXyz: [0.29198, 0.69225, 0.04189],
    bXyz: [0.1571, 0.06657, 0.78407],
    trcTag: makeSrgbTrcTag(),
  });
  return wrapRawIccToApp2Segments(icc)[0];
}

/**
 * Generates a valid ICC v2 Adobe RGB (1998) profile (D50-adapted primaries, gamma 563/256)
 * packaged as a JPEG APP2 segment.
 */
export function buildAdobeRgbApp2Segment(): Uint8Array {
  const icc = buildRgbMatrixIccProfile({
    description: 'Adobe RGB (1998)',
    copyright: 'SHUNYIN Adobe RGB (1998)',
    rXyz: [0.60974, 0.31111, 0.01947],
    gXyz: [0.20528, 0.62567, 0.06087],
    bXyz: [0.14919, 0.06322, 0.74457],
    trcTag: makeGammaTrcTag(563 / 256),
  });
  return wrapRawIccToApp2Segments(icc)[0];
}

export interface ExtractedJpegIcc {
  name: string;
  rawProfile: Uint8Array;
}

/**
 * Extracts single- or multi-chunk ICC profile payloads from a JPEG byte stream and identifies standard names.
 */
export function extractJpegIccProfile(bytes: Uint8Array): ExtractedJpegIcc | null {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) {
    return null;
  }

  const chunks: Array<{ seq: number; data: Uint8Array }> = [];
  let offset = 2;

  while (offset + 4 < bytes.length) {
    if (bytes[offset] !== 0xff) break;

    const marker = bytes[offset + 1];
    if (marker === 0xda || marker === 0xd9) break;

    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      offset += 2;
      continue;
    }

    const segLen = (bytes[offset + 2] << 8) | bytes[offset + 3];
    if (segLen < 2 || offset + 2 + segLen > bytes.length) break;

    if (marker === 0xe2 && segLen > 16) {
      const header = new TextDecoder('ascii').decode(bytes.subarray(offset + 4, offset + 16));
      if (header === 'ICC_PROFILE\0') {
        const seq = bytes[offset + 16];
        const data = bytes.slice(offset + 18, offset + 2 + segLen);
        chunks.push({ seq, data });
      }
    }

    offset += 2 + segLen;
  }

  if (!chunks.length) {
    return null;
  }

  chunks.sort((a, b) => a.seq - b.seq);
  const totalBytes = chunks.reduce((sum, c) => sum + c.data.length, 0);
  const rawProfile = new Uint8Array(totalBytes);
  let cursor = 0;
  for (const chunk of chunks) {
    rawProfile.set(chunk.data, cursor);
    cursor += chunk.data.length;
  }

  const headerText = new TextDecoder('latin1').decode(rawProfile.subarray(0, Math.min(rawProfile.length, 4096)));
  let name = 'Embedded ICC';
  if (/Display\s*P3|Apple\s*Display\s*P3|\bP3\b/i.test(headerText)) {
    name = 'Display P3';
  } else if (/Adobe\s*RGB/i.test(headerText)) {
    name = 'Adobe RGB (1998)';
  } else if (/sRGB/i.test(headerText)) {
    name = 'sRGB IEC61966-2.1';
  }

  return { name, rawProfile };
}
