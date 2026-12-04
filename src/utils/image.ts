import { parse as parseExif } from 'exifr';
import type { ExifData, Language, WorkspaceImage } from '../types/app';
import { deriveBaseName, formatBytes, formatResolution } from './format';

export const ACCEPTED_IMAGE_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
export const ACCEPTED_IMAGE_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp'];
export const MAX_FILE_SIZE = 80 * 1024 * 1024;

export interface ImportedImagePayload {
  image: WorkspaceImage;
  baseName: string;
  exifOverrides: Partial<ExifData>;
}

interface ParsedExifTags {
  Make?: unknown;
  Model?: unknown;
  LensModel?: unknown;
  LensInfo?: unknown;
  LensSpecification?: unknown;
  FocalLength?: unknown;
  FocalLengthIn35mmFormat?: unknown;
  FNumber?: unknown;
  ApertureValue?: unknown;
  ExposureTime?: unknown;
  ShutterSpeedValue?: unknown;
  ISO?: unknown;
  PhotographicSensitivity?: unknown;
  ISOSpeedRatings?: unknown;
  DateTimeOriginal?: unknown;
  CreateDate?: unknown;
  ColorSpace?: unknown;
  BitsPerSample?: unknown;
  BitDepth?: unknown;
  MeteringMode?: unknown;
  FocusMode?: unknown;
  AFMode?: unknown;
}

export function isAcceptedImageFile(file: File) {
  const normalizedType = file.type.toLowerCase();
  if (ACCEPTED_IMAGE_TYPES.includes(normalizedType)) {
    return true;
  }

  const normalizedName = file.name.toLowerCase();
  return ACCEPTED_IMAGE_EXTENSIONS.some((extension) => normalizedName.endsWith(extension));
}

export async function loadImageElement(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Failed to load image.'));
    image.src = src;
  });
}

export async function createScaledDataUrl(
  src: string,
  maxEdge: number,
  mimeType = 'image/jpeg',
  quality = 0.88,
) {
  const image = await loadImageElement(src);
  const scale = Math.min(1, maxEdge / Math.max(image.naturalWidth, image.naturalHeight));
  const width = Math.max(1, Math.round(image.naturalWidth * scale));
  const height = Math.max(1, Math.round(image.naturalHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const context = canvas.getContext('2d');
  if (!context) {
    throw new Error('Canvas unavailable.');
  }

  context.drawImage(image, 0, 0, width, height);
  return canvas.toDataURL(mimeType, quality);
}

function asText(value: unknown): string | undefined {
  if (typeof value === 'string') {
    const text = value.trim();
    return text || undefined;
  }

  if (typeof value === 'number' && Number.isFinite(value)) {
    return String(value);
  }

  if (Array.isArray(value)) {
    const text = value.map(asText).filter(Boolean).join(' ');
    return text || undefined;
  }

  return undefined;
}

function asNumber(value: unknown): number | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === 'string') {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }

  if (Array.isArray(value)) {
    for (const item of value) {
      const parsed = asNumber(item);
      if (parsed !== undefined) {
        return parsed;
      }
    }
  }

  return undefined;
}

function dedupeCameraLabel(make?: string, model?: string) {
  if (make && model) {
    const lowerMake = make.toLowerCase();
    const lowerModel = model.toLowerCase();
    if (lowerModel.startsWith(lowerMake)) {
      return model;
    }
    return `${make} ${model}`;
  }

  return make ?? model;
}

function formatDecimal(value: number, digits = 1) {
  return Number.isInteger(value) ? String(value) : value.toFixed(digits).replace(/\.0$/, '');
}

function formatAperture(value: unknown) {
  const numeric = asNumber(value);
  if (numeric !== undefined && numeric > 0) {
    return `f/${formatDecimal(numeric, 1)}`;
  }

  const text = asText(value);
  if (!text) {
    return undefined;
  }

  return text.toLowerCase().startsWith('f/') ? text : `f/${text}`;
}

function formatShutter(value: unknown) {
  const numeric = asNumber(value);
  if (numeric !== undefined && numeric > 0) {
    if (numeric >= 1) {
      return `${formatDecimal(numeric, 1)}s`;
    }

    const denominator = Math.round(1 / numeric);
    return denominator > 1 ? `1/${denominator}s` : `${formatDecimal(numeric, 2)}s`;
  }

  return asText(value);
}

function formatIso(value: unknown) {
  const numeric = asNumber(value);
  if (numeric !== undefined && numeric > 0) {
    return `ISO ${Math.round(numeric)}`;
  }

  return asText(value);
}

function formatFocalLength(value: unknown) {
  const numeric = asNumber(value);
  if (numeric !== undefined && numeric > 0) {
    return `${formatDecimal(numeric, 1)}mm`;
  }

  return undefined;
}

function formatCaptureDate(value: unknown): string | undefined {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    const y = value.getFullYear();
    const m = String(value.getMonth() + 1).padStart(2, '0');
    const d = String(value.getDate()).padStart(2, '0');
    const hh = String(value.getHours()).padStart(2, '0');
    const mm = String(value.getMinutes()).padStart(2, '0');
    return `${y}.${m}.${d} ${hh}:${mm}`;
  }

  if (typeof value === 'string') {
    const match = value.trim().match(/^(\d{4})[:-](\d{2})[:-](\d{2})[T\s](\d{2}):(\d{2})/);
    if (match) {
      return `${match[1]}.${match[2]}.${match[3]} ${match[4]}:${match[5]}`;
    }
  }

  return undefined;
}

function formatBitDepth(value: unknown) {
  if (Array.isArray(value)) {
    const numericValues = value.map(asNumber).filter((item): item is number => item !== undefined);
    if (!numericValues.length) {
      return asText(value);
    }

    const unique = Array.from(new Set(numericValues));
    return unique.length === 1 ? `${unique[0]}-bit` : `${unique.join('/')} bit`;
  }

  const numeric = asNumber(value);
  if (numeric !== undefined && numeric > 0) {
    return `${numeric}-bit`;
  }

  return asText(value);
}

function formatColorSpace(value: unknown, detectedIcc?: string) {
  if (detectedIcc) {
    return detectedIcc;
  }

  const text = asText(value);
  if (!text) {
    return undefined;
  }

  if (text === '1') {
    return 'sRGB';
  }

  if (text === '2' || text === '65535') {
    return 'Adobe RGB / Uncalibrated';
  }

  return text;
}

export async function detectJpegIccProfile(file: File | Blob): Promise<string | undefined> {
  try {
    const headBuffer = await file.slice(0, 262144).arrayBuffer();
    const bytes = new Uint8Array(headBuffer);
    if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) {
      return undefined;
    }

    let offset = 2;
    while (offset + 4 < bytes.length) {
      if (bytes[offset] !== 0xff) {
        break;
      }

      const marker = bytes[offset + 1];
      if (marker === 0xda || marker === 0xd9) {
        break;
      }

      if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
        offset += 2;
        continue;
      }

      const segLen = (bytes[offset + 2] << 8) | bytes[offset + 3];
      if (segLen < 2 || offset + 2 + segLen > bytes.length) {
        break;
      }

      if (marker === 0xe2 && segLen > 16) {
        const header = new TextDecoder('ascii').decode(bytes.slice(offset + 4, offset + 16));
        if (header === 'ICC_PROFILE\0') {
          const payloadText = new TextDecoder('latin1').decode(
            bytes.slice(offset + 18, offset + 2 + segLen),
          );
          if (/Display\s*P3|Apple\s*Display\s*P3|P3/i.test(payloadText)) {
            return 'Display P3';
          }
          if (/Adobe\s*RGB/i.test(payloadText)) {
            return 'Adobe RGB (1998)';
          }
          if (/sRGB/i.test(payloadText)) {
            return 'sRGB IEC61966-2.1';
          }
          return 'Embedded ICC';
        }
      }

      offset += 2 + segLen;
    }
  } catch {
    return undefined;
  }

  return undefined;
}

async function parseExifOverrides(source: File | Blob, detectedIcc?: string): Promise<Partial<ExifData>> {
  const metadata = (await parseExif(source, {
    tiff: true,
    ifd0: {},
    exif: true,
    gps: false,
    interop: false,
    xmp: false,
    icc: false,
    iptc: false,
    jfif: false,
    ihdr: false,
    sanitize: true,
    mergeOutput: true,
    translateKeys: true,
    translateValues: true,
    reviveValues: true,
  })) as ParsedExifTags | undefined;

  if (!metadata) {
    return detectedIcc ? { colorSpace: detectedIcc } : {};
  }

  return {
    cameraBody: dedupeCameraLabel(asText(metadata.Make), asText(metadata.Model)),
    lens: asText(metadata.LensModel) ?? asText(metadata.LensInfo) ?? asText(metadata.LensSpecification),
    focalLength: formatFocalLength(metadata.FocalLengthIn35mmFormat ?? metadata.FocalLength),
    aperture: formatAperture(metadata.FNumber ?? metadata.ApertureValue),
    shutter: formatShutter(metadata.ExposureTime ?? metadata.ShutterSpeedValue),
    iso: formatIso(metadata.ISO ?? metadata.PhotographicSensitivity ?? metadata.ISOSpeedRatings),
    captureDate: formatCaptureDate(metadata.DateTimeOriginal ?? metadata.CreateDate),
    colorSpace: formatColorSpace(metadata.ColorSpace, detectedIcc),
    bitDepth: formatBitDepth(metadata.BitsPerSample ?? metadata.BitDepth),
    metering: asText(metadata.MeteringMode),
    focusMode: asText(metadata.FocusMode) ?? asText(metadata.AFMode),
  };
}

async function readExifOverrides(file: File, detectedIcc?: string): Promise<Partial<ExifData>> {
  try {
    return await parseExifOverrides(file, detectedIcc);
  } catch {
    return detectedIcc ? { colorSpace: detectedIcc } : {};
  }
}

function createImageId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `img-${crypto.randomUUID()}`;
  }

  return `img-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export async function importImageFile(
  file: File,
  objectUrl: string,
  language: Language,
  explicitOverrides?: Partial<ExifData>,
): Promise<ImportedImagePayload> {
  const preview = await loadImageElement(objectUrl);
  const persistedSrc = await createScaledDataUrl(objectUrl, 1600, 'image/jpeg', 0.9);
  const baseName = deriveBaseName(file.name);
  const createdAt = new Date().toISOString();
  const detectedIcc = await detectJpegIccProfile(file);
  const exifOverrides = explicitOverrides ?? (await readExifOverrides(file, detectedIcc));

  return {
    image: {
      id: createImageId(),
      name: baseName,
      src: objectUrl,
      persistedSrc,
      objectUrl,
      width: preview.naturalWidth,
      height: preview.naturalHeight,
      sizeBytes: file.size,
      mimeType: file.type || 'image/jpeg',
      iccProfileName: exifOverrides.colorSpace ?? detectedIcc,
      createdAt,
    },
    baseName,
    exifOverrides,
  };
}

/**
 * Generates an offline architectural twilight test photograph with authentic optical metadata
 * so new visitors can test the darkroom workbench in zero clicks.
 */
export async function createSampleNegativeFile(): Promise<{
  file: File;
  exifOverrides: Partial<ExifData>;
}> {
  const width = 1800;
  const height = 1200;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas unavailable.');
  }

  // Twilight sky gradient
  const sky = ctx.createLinearGradient(0, 0, 0, height * 0.72);
  sky.addColorStop(0, '#101826');
  sky.addColorStop(0.45, '#25354B');
  sky.addColorStop(0.82, '#6E5A58');
  sky.addColorStop(1, '#C58A63');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  // Subtle horizon glow
  const sunGlow = ctx.createRadialGradient(width * 0.34, height * 0.66, 20, width * 0.34, height * 0.66, 520);
  sunGlow.addColorStop(0, 'rgba(246, 189, 134, 0.48)');
  sunGlow.addColorStop(0.5, 'rgba(209, 133, 98, 0.14)');
  sunGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = sunGlow;
  ctx.fillRect(0, 0, width, height);

  // Distant mountain ridge
  ctx.fillStyle = '#181E28';
  ctx.beginPath();
  ctx.moveTo(0, height * 0.68);
  ctx.lineTo(width * 0.22, height * 0.61);
  ctx.lineTo(width * 0.48, height * 0.65);
  ctx.lineTo(width * 0.76, height * 0.59);
  ctx.lineTo(width, height * 0.64);
  ctx.lineTo(width, height);
  ctx.lineTo(0, height);
  ctx.closePath();
  ctx.fill();

  // Architectural concrete gallery pavilion
  ctx.fillStyle = '#0F1216';
  ctx.fillRect(width * 0.52, height * 0.31, width * 0.37, height * 0.46);

  // Concrete overhang & vertical ribs
  ctx.fillStyle = '#1B2027';
  ctx.fillRect(width * 0.49, height * 0.29, width * 0.42, height * 0.045);
  ctx.fillStyle = '#0B0D10';
  for (let i = 0; i < 6; i += 1) {
    ctx.fillRect(width * (0.54 + i * 0.058), height * 0.335, 10, height * 0.435);
  }

  // Warm museum interior aperture
  const interior = ctx.createLinearGradient(width * 0.58, height * 0.44, width * 0.58, height * 0.71);
  interior.addColorStop(0, '#F0C792');
  interior.addColorStop(1, '#A66E3E');
  ctx.fillStyle = interior;
  ctx.fillRect(width * 0.56, height * 0.44, width * 0.22, height * 0.27);

  // Foreground reflecting basin
  const water = ctx.createLinearGradient(0, height * 0.74, 0, height);
  water.addColorStop(0, '#141820');
  water.addColorStop(1, '#08090C');
  ctx.fillStyle = water;
  ctx.fillRect(0, height * 0.74, width, height * 0.26);

  // Water reflection of warm interior
  const reflect = ctx.createLinearGradient(0, height * 0.74, 0, height * 0.98);
  reflect.addColorStop(0, 'rgba(232, 178, 118, 0.28)');
  reflect.addColorStop(1, 'rgba(232, 178, 118, 0.02)');
  ctx.fillStyle = reflect;
  ctx.fillRect(width * 0.56, height * 0.74, width * 0.22, height * 0.24);

  // Subtle horizon line
  ctx.fillStyle = 'rgba(255, 232, 204, 0.22)';
  ctx.fillRect(0, height * 0.74, width, 2);

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, 'image/jpeg', 0.94),
  );
  if (!blob) {
    throw new Error('Failed to build sample negative.');
  }

  const file = new File([blob], 'naoshima_dusk_01.jpg', { type: 'image/jpeg' });

  return {
    file,
    exifOverrides: {
      cameraBody: 'Leica M11',
      lens: 'APO-Summicron-M 35mm f/2 ASPH',
      focalLength: '35mm',
      aperture: 'f/2',
      shutter: '1/1000s',
      iso: 'ISO 64',
      captureDate: '2026.10.18 17:42',
      colorSpace: 'Display P3',
      bitDepth: '14-bit',
      metering: 'Center-weighted',
      focusMode: 'Manual',
      watermarkTitle: 'NAOSHIMA STUDY',
    },
  };
}
