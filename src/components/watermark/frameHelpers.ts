import type { ExifData, FramingRecipe } from '../../types/app';

import { detectCameraBrand } from './brandEmblems';

export interface ResolvedPlateStrings {
  cameraText: string;
  lensText: string;
  exposureLine: string;
  captureDateText: string;
  signatureText: string;
  folioTitleText: string;
  hasMark: boolean;
  hasEmblem: boolean;
}

function clean(value?: string): string {
  const trimmed = (value ?? '').trim();
  if (!trimmed || trimmed === '--') {
    return '';
  }
  return trimmed;
}

export function truncateText(value: string, maxLength: number): string {
  if (value.length <= maxLength) {
    return value;
  }
  return `${value.slice(0, Math.max(0, maxLength - 1)).trimEnd()}…`;
}

export function maxChars(width: number, fontSize: number): number {
  return Math.max(6, Math.floor(width / (fontSize * 0.56)));
}

export function resolvePlateStrings(exifData: ExifData, recipe: FramingRecipe): ResolvedPlateStrings {
  const { visibleFields } = recipe;

  const cameraText = visibleFields.cameraBody ? clean(exifData.cameraBody) : '';
  const lensText = visibleFields.lens ? clean(exifData.lens) : '';
  const focal = visibleFields.focalLength ? clean(exifData.focalLength) : '';

  const exposureParts: string[] = [];
  if (focal) {
    exposureParts.push(focal);
  }
  if (visibleFields.exposure) {
    const ap = clean(exifData.aperture);
    const sh = clean(exifData.shutter);
    const iso = clean(exifData.iso);
    if (ap) exposureParts.push(ap);
    if (sh) exposureParts.push(sh);
    if (iso) exposureParts.push(iso);
  }

  const captureDateText = visibleFields.captureDate ? clean(exifData.captureDate) : '';
  const signatureText = visibleFields.signature ? clean(recipe.signatureText) : '';
  const folioTitleText = clean(exifData.watermarkTitle) || signatureText || cameraText;
  const hasMark = Boolean(visibleFields.signature && recipe.signatureMarkDataUrl);
  const hasEmblem = Boolean(
    visibleFields.brandEmblem && !hasMark && detectCameraBrand(exifData.cameraBody),
  );

  return {
    cameraText,
    lensText,
    exposureLine: exposureParts.join(' · '),
    captureDateText,
    signatureText,
    folioTitleText,
    hasMark,
    hasEmblem,
  };
}
