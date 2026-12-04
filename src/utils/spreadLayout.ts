import type { MarginScale, SpreadLayoutId } from '../types/app';

export interface SpreadSlotRect {
  sourceIndex: number;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface SpreadLayoutGeometry {
  canvasWidth: number;
  canvasHeight: number;
  slots: SpreadSlotRect[];
  gutterX?: number;
  topMargin: number;
  bottomMargin: number;
  leftMargin: number;
  rightMargin: number;
  layoutScale: number;
}

const SPREAD_MARGIN_MULTIPLIER: Record<MarginScale, number> = {
  compact: 0.72,
  standard: 1.0,
  gallery: 1.42,
};

/**
 * Computes zero-crop curated diptych / triptych geometries.
 * Every slot preserves the exact natural aspect ratio of its source frame and never overlaps.
 */
export function computeSpreadLayout(
  frames: Array<{ width: number; height: number }>,
  layoutId: SpreadLayoutId,
  marginScale: MarginScale,
): SpreadLayoutGeometry {
  const safeFrames = frames.map((f) => ({
    width: Math.max(1, Math.round(f.width || 1600)),
    height: Math.max(1, Math.round(f.height || 1066)),
  }));

  if (safeFrames.length === 0) {
    return {
      canvasWidth: 1600,
      canvasHeight: 1066,
      slots: [],
      topMargin: 80,
      bottomMargin: 160,
      leftMargin: 80,
      rightMargin: 80,
      layoutScale: 1,
    };
  }

  if (safeFrames.length === 1) {
    const f = safeFrames[0];
    const pad = Math.round(f.height * 0.08);
    const bottom = Math.round(f.height * 0.16);
    return {
      canvasWidth: f.width + pad * 2,
      canvasHeight: f.height + pad + bottom,
      slots: [{ sourceIndex: 0, x: pad, y: pad, width: f.width, height: f.height }],
      topMargin: pad,
      bottomMargin: bottom,
      leftMargin: pad,
      rightMargin: pad,
      layoutScale: Math.max(Math.max(f.width, f.height) / 1600, 1),
    };
  }

  const mf = SPREAD_MARGIN_MULTIPLIER[marginScale];

  if (layoutId === 'triptych-strip') {
    const used = safeFrames.slice(0, 3);
    const baseH = Math.min(...used.map((f) => f.height));
    const gap = Math.max(16, Math.round(baseH * 0.028 * mf));
    const sidePad = Math.max(28, Math.round(baseH * 0.06 * mf));
    const topPad = sidePad;
    const bottomPad = Math.max(88, Math.round(baseH * 0.14 * mf));

    let cursorX = sidePad;
    const slots: SpreadSlotRect[] = used.map((f, idx) => {
      const slotW = Math.max(1, Math.round((baseH * f.width) / f.height));
      const rect: SpreadSlotRect = {
        sourceIndex: idx,
        x: cursorX,
        y: topPad,
        width: slotW,
        height: baseH,
      };
      cursorX += slotW + (idx < used.length - 1 ? gap : 0);
      return rect;
    });

    const canvasWidth = cursorX + sidePad;
    const canvasHeight = topPad + baseH + bottomPad;

    return {
      canvasWidth,
      canvasHeight,
      slots,
      topMargin: topPad,
      bottomMargin: bottomPad,
      leftMargin: sidePad,
      rightMargin: sidePad,
      layoutScale: Math.max(Math.max(canvasWidth, canvasHeight) / 1800, 1),
    };
  }

  const f0 = safeFrames[0];
  const f1 = safeFrames[1];

  if (layoutId === 'diptych-lead') {
    const baseH = Math.min(f0.height, f1.height);
    const h0 = baseH;
    const w0 = Math.max(1, Math.round((h0 * f0.width) / f0.height));
    const h1 = Math.max(1, Math.round(baseH * 0.72));
    const w1 = Math.max(1, Math.round((h1 * f1.width) / f1.height));

    const gap = Math.max(24, Math.round(baseH * 0.056 * mf));
    const sidePad = Math.max(32, Math.round(baseH * 0.068 * mf));
    const topPad = sidePad;
    const bottomPad = Math.max(92, Math.round(baseH * 0.145 * mf));

    const slots: SpreadSlotRect[] = [
      { sourceIndex: 0, x: sidePad, y: topPad, width: w0, height: h0 },
      { sourceIndex: 1, x: sidePad + w0 + gap, y: topPad + (h0 - h1), width: w1, height: h1 },
    ];

    const canvasWidth = sidePad * 2 + w0 + gap + w1;
    const canvasHeight = topPad + baseH + bottomPad;

    return {
      canvasWidth,
      canvasHeight,
      slots,
      topMargin: topPad,
      bottomMargin: bottomPad,
      leftMargin: sidePad,
      rightMargin: sidePad,
      layoutScale: Math.max(Math.max(canvasWidth, canvasHeight) / 1800, 1),
    };
  }

  if (layoutId === 'book-spread') {
    const baseH = Math.min(f0.height, f1.height);
    const w0Nat = Math.round((baseH * f0.width) / f0.height);
    const w1Nat = Math.round((baseH * f1.width) / f1.height);
    const maxSlotW = Math.max(w0Nat, w1Nat);

    const outerPad = Math.max(36, Math.round(baseH * 0.08 * mf));
    const innerGutterPad = Math.max(24, Math.round(baseH * 0.055 * mf));
    const topPad = Math.max(38, Math.round(baseH * 0.085 * mf));
    const bottomPad = Math.max(96, Math.round(baseH * 0.15 * mf));

    const pageW = maxSlotW + outerPad + innerGutterPad;
    const canvasWidth = pageW * 2;
    const canvasHeight = topPad + baseH + bottomPad;
    const availW = pageW - outerPad - innerGutterPad;
    const availH = baseH;

    const fitInsideBox = (src: { width: number; height: number }, boxX: number, boxY: number, idx: number): SpreadSlotRect => {
      const scale = Math.min(availW / src.width, availH / src.height);
      const w = Math.max(1, Math.round(src.width * scale));
      const h = Math.max(1, Math.round(src.height * scale));
      const x = boxX + Math.round((availW - w) / 2);
      // Gallery upper-weighted vertical balance (42% top space)
      const y = boxY + Math.round((availH - h) * 0.42);
      return { sourceIndex: idx, x, y, width: w, height: h };
    };

    const slots: SpreadSlotRect[] = [
      fitInsideBox(f0, outerPad, topPad, 0),
      fitInsideBox(f1, pageW + innerGutterPad, topPad, 1),
    ];

    return {
      canvasWidth,
      canvasHeight,
      slots,
      gutterX: pageW,
      topMargin: topPad,
      bottomMargin: bottomPad,
      leftMargin: outerPad,
      rightMargin: outerPad,
      layoutScale: Math.max(Math.max(canvasWidth, canvasHeight) / 1800, 1),
    };
  }

  // Default: 'diptych-equal'
  const baseH = Math.min(f0.height, f1.height);
  const w0 = Math.max(1, Math.round((baseH * f0.width) / f0.height));
  const w1 = Math.max(1, Math.round((baseH * f1.width) / f1.height));
  const gap = Math.max(18, Math.round(baseH * 0.036 * mf));
  const sidePad = Math.max(30, Math.round(baseH * 0.068 * mf));
  const topPad = sidePad;
  const bottomPad = Math.max(90, Math.round(baseH * 0.145 * mf));

  const slots: SpreadSlotRect[] = [
    { sourceIndex: 0, x: sidePad, y: topPad, width: w0, height: baseH },
    { sourceIndex: 1, x: sidePad + w0 + gap, y: topPad, width: w1, height: baseH },
  ];

  const canvasWidth = sidePad * 2 + w0 + gap + w1;
  const canvasHeight = topPad + baseH + bottomPad;

  return {
    canvasWidth,
    canvasHeight,
    slots,
    topMargin: topPad,
    bottomMargin: bottomPad,
    leftMargin: sidePad,
    rightMargin: sidePad,
    layoutScale: Math.max(Math.max(canvasWidth, canvasHeight) / 1800, 1),
  };
}
