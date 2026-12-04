import type { AspectRatioPreset, FramingRecipe, MarginScale, StyleId, VerticalBias } from '../types/app';

export interface FrameLayoutGeometry {
  canvasWidth: number;
  canvasHeight: number;
  photoX: number;
  photoY: number;
  photoWidth: number;
  photoHeight: number;
  topMargin: number;
  bottomMargin: number;
  leftMargin: number;
  rightMargin: number;
  layoutScale: number;
  isPortrait: boolean;
}

const MARGIN_MULTIPLIER: Record<MarginScale, number> = {
  compact: 0.72,
  standard: 1.0,
  gallery: 1.42,
};

export interface PrintPaperSpec {
  widthMm: number;
  heightMm: number;
  label: string;
}

export type PrintAspectPreset = 'a4' | 'a3' | '8x10' | '4x6';

export const PRINT_PAPER_SPECS: Record<PrintAspectPreset, PrintPaperSpec> = {
  a4: { widthMm: 210, heightMm: 297, label: 'A4' },
  a3: { widthMm: 297, heightMm: 420, label: 'A3' },
  '8x10': { widthMm: 203.2, heightMm: 254, label: '8×10"' },
  '4x6': { widthMm: 101.6, heightMm: 152.4, label: '4×6"' },
};

export interface PrintDimensionInfo {
  widthMm: number;
  heightMm: number;
  widthIn: number;
  heightIn: number;
  effectiveDpi: number;
  isLowDpi: boolean;
  isPrintPreset: boolean;
  paperLabel?: string;
}

const SCREEN_ASPECT_RATIO_VALUE: Record<'3:4' | '4:5' | '1:1' | '16:9', number> = {
  '3:4': 3 / 4,
  '4:5': 4 / 5,
  '1:1': 1,
  '16:9': 16 / 9,
};

export function isPrintAspectPreset(aspectRatio: AspectRatioPreset): aspectRatio is PrintAspectPreset {
  return aspectRatio in PRINT_PAPER_SPECS;
}

function resolveTargetAspectRatio(
  aspectRatio: AspectRatioPreset,
  sourceWidth: number,
  sourceHeight: number,
): number | null {
  if (aspectRatio === 'original') {
    return null;
  }
  if (isPrintAspectPreset(aspectRatio)) {
    const spec = PRINT_PAPER_SPECS[aspectRatio];
    const shortSide = Math.min(spec.widthMm, spec.heightMm);
    const longSide = Math.max(spec.widthMm, spec.heightMm);
    return sourceWidth >= sourceHeight ? longSide / shortSide : shortSide / longSide;
  }
  return SCREEN_ASPECT_RATIO_VALUE[aspectRatio];
}

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

export function getWatermarkLayoutScale(sourceWidth: number, sourceHeight: number) {
  return Math.max(Math.max(sourceWidth, sourceHeight) / 1600, 1);
}

function computeBaseMargins(
  styleId: StyleId,
  sourceWidth: number,
  sourceHeight: number,
  marginFactor: number,
) {
  const layoutScale = getWatermarkLayoutScale(sourceWidth, sourceHeight);
  const scaledMax = (val: number) => Math.round(val * layoutScale * marginFactor);
  const minEdge = Math.min(sourceWidth, sourceHeight);
  const isPortrait = sourceHeight > sourceWidth * 1.12;
  const s = (v: number) => Math.round(v * marginFactor);

  switch (styleId) {
    case 'minimal-white-footer': {
      const side = clamp(s(sourceWidth * 0.022), 0, scaledMax(48));
      const top = side;
      const bottom = clamp(
        s(isPortrait ? sourceWidth * 0.175 : sourceHeight * 0.135),
        isPortrait ? 92 : 76,
        scaledMax(isPortrait ? 225 : 165),
      );
      return { top, bottom, left: side, right: side, layoutScale, isPortrait };
    }
    case 'editorial-folio': {
      const side = clamp(s(minEdge * 0.058), 32, scaledMax(110));
      const top = clamp(s(minEdge * 0.115), 72, scaledMax(185));
      const bottom = clamp(s(minEdge * 0.125), 78, scaledMax(205));
      return { top, bottom, left: side, right: side, layoutScale, isPortrait };
    }
    case 'film-border': {
      const side = clamp(s(minEdge * 0.072), 42, scaledMax(118));
      const top = clamp(s(minEdge * 0.055), 32, scaledMax(92));
      const bottom = clamp(
        s(minEdge * (isPortrait ? 0.18 : 0.16)),
        isPortrait ? 104 : 92,
        scaledMax(isPortrait ? 245 : 215),
      );
      return { top, bottom, left: side, right: side, layoutScale, isPortrait };
    }
    case 'portrait-gallery-card': {
      const side = clamp(s(minEdge * 0.115), 42, scaledMax(148));
      const top = clamp(s(minEdge * 0.085), 32, scaledMax(108));
      const bottom = clamp(
        s(minEdge * (isPortrait ? 0.23 : 0.21)),
        isPortrait ? 124 : 112,
        scaledMax(isPortrait ? 275 : 245),
      );
      return { top, bottom, left: side, right: side, layoutScale, isPortrait };
    }
    case 'white-footer-brand': {
      const side = clamp(s(sourceWidth * 0.02), 0, scaledMax(44));
      const top = side;
      const bottom = clamp(
        s(isPortrait ? sourceWidth * 0.16 : sourceHeight * 0.125),
        isPortrait ? 94 : 74,
        scaledMax(isPortrait ? 210 : 148),
      );
      return { top, bottom, left: side, right: side, layoutScale, isPortrait };
    }
    case 'minimal-black-frame': {
      const side = clamp(s(minEdge * 0.054), 28, scaledMax(90));
      const top = side;
      const bottom = clamp(s(minEdge * 0.115), 74, scaledMax(168));
      return { top, bottom, left: side, right: side, layoutScale, isPortrait };
    }
    case 'polaroid-style': {
      const side = clamp(s(minEdge * 0.065), 34, scaledMax(96));
      const top = side;
      const bottom = clamp(s(minEdge * 0.22), 118, scaledMax(290));
      return { top, bottom, left: side, right: side, layoutScale, isPortrait };
    }
  }
}

/**
 * Single source of truth for zero-crop outer-frame geometry.
 * Guarantees photoWidth === sourceWidth and photoHeight === sourceHeight (zero cropped pixels).
 */
export function computeFrameLayout(
  sourceWidth: number,
  sourceHeight: number,
  recipe: Pick<FramingRecipe, 'styleId' | 'aspectRatio' | 'verticalBias' | 'marginScale'>,
): FrameLayoutGeometry {
  const safeW = Math.max(1, Math.round(sourceWidth));
  const safeH = Math.max(1, Math.round(sourceHeight));
  const marginFactor = MARGIN_MULTIPLIER[recipe.marginScale];
  const base = computeBaseMargins(recipe.styleId, safeW, safeH, marginFactor);

  let canvasWidth = safeW + base.left + base.right;
  let canvasHeight = safeH + base.top + base.bottom;
  let leftMargin = base.left;
  let rightMargin = base.right;
  let topMargin = base.top;
  let bottomMargin = base.bottom;

  const targetRatio = resolveTargetAspectRatio(recipe.aspectRatio, safeW, safeH);
  if (targetRatio !== null) {
    const currentRatio = canvasWidth / canvasHeight;

    if (currentRatio < targetRatio) {
      // Need wider outer mat (add horizontal neutral margins equally)
      const neededWidth = Math.round(canvasHeight * targetRatio);
      const extraX = Math.max(0, neededWidth - canvasWidth);
      const halfX = Math.floor(extraX / 2);
      leftMargin += halfX;
      rightMargin += extraX - halfX;
      canvasWidth = safeW + leftMargin + rightMargin;
    } else if (currentRatio > targetRatio) {
      // Need taller outer mat (distribute vertically according to verticalBias)
      const neededHeight = Math.round(canvasWidth / targetRatio);
      const extraY = Math.max(0, neededHeight - canvasHeight);
      const topShare = recipe.verticalBias === 'gallery' ? 0.38 : 0.5;
      const addTop = Math.round(extraY * topShare);
      topMargin += addTop;
      bottomMargin += extraY - addTop;
      canvasHeight = safeH + topMargin + bottomMargin;
    }
  }

  return {
    canvasWidth,
    canvasHeight,
    photoX: leftMargin,
    photoY: topMargin,
    photoWidth: safeW,
    photoHeight: safeH,
    topMargin,
    bottomMargin,
    leftMargin,
    rightMargin,
    layoutScale: base.layoutScale,
    isPortrait: base.isPortrait,
  };
}

/**
 * Computes physical fine-art print dimensions and effective pixel density (DPI)
 * for live print ruler display without modifying or scaling source pixels.
 */
export function getPrintDimensions(
  canvasWidth: number,
  canvasHeight: number,
  aspectRatio: AspectRatioPreset,
  dpi: number,
): PrintDimensionInfo {
  const safeDpi = Math.max(1, dpi);

  if (isPrintAspectPreset(aspectRatio)) {
    const spec = PRINT_PAPER_SPECS[aspectRatio];
    const shortMm = Math.min(spec.widthMm, spec.heightMm);
    const longMm = Math.max(spec.widthMm, spec.heightMm);
    const isLandscape = canvasWidth >= canvasHeight;
    const widthMm = Math.round((isLandscape ? longMm : shortMm) * 10) / 10;
    const heightMm = Math.round((isLandscape ? shortMm : longMm) * 10) / 10;
    const widthIn = widthMm / 25.4;
    const heightIn = heightMm / 25.4;
    const effectiveDpi = Math.max(1, Math.round(Math.min(canvasWidth / widthIn, canvasHeight / heightIn)));

    return {
      widthMm,
      heightMm,
      widthIn: Math.round(widthIn * 10) / 10,
      heightIn: Math.round(heightIn * 10) / 10,
      effectiveDpi,
      isLowDpi: effectiveDpi < 240,
      isPrintPreset: true,
      paperLabel: spec.label,
    };
  }

  const widthIn = canvasWidth / safeDpi;
  const heightIn = canvasHeight / safeDpi;
  return {
    widthMm: Math.round(widthIn * 25.4),
    heightMm: Math.round(heightIn * 25.4),
    widthIn: Math.round(widthIn * 10) / 10,
    heightIn: Math.round(heightIn * 10) / 10,
    effectiveDpi: safeDpi,
    isLowDpi: false,
    isPrintPreset: false,
  };
}
