import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { FRAME_FONTS, PAPER_TONES } from '../data/mockData';
import { FRAME_RENDERERS } from '../components/watermark/FrameComposition';
import { SpreadComposition } from '../components/watermark/SpreadComposition';
import type { ExifData, FramingRecipe, SpreadLayoutId, WorkspaceItem } from '../types/app';
import { computeFrameLayout, type FrameLayoutGeometry } from './framingLayout';
import { computeSpreadLayout, type SpreadLayoutGeometry } from './spreadLayout';

interface OverlayMarkupOptions {
  sourceWidth: number;
  sourceHeight: number;
  exifData: ExifData;
  recipe: FramingRecipe;
  imageHref?: string;
  excludePhoto?: boolean;
}

/**
 * Renders the outer-frame SVG markup deterministically for high-resolution Canvas export.
 */
export function buildOuterFrameSvgDataUrl(options: OverlayMarkupOptions): {
  dataUrl: string;
  layout: FrameLayoutGeometry;
} {
  const layout = computeFrameLayout(options.sourceWidth, options.sourceHeight, options.recipe);
  const palette = PAPER_TONES[options.recipe.paperTone];
  const fontStack = FRAME_FONTS[options.recipe.fontFamily];
  const Renderer = FRAME_RENDERERS[options.recipe.styleId];

  const svgMarkup = renderToStaticMarkup(
    createElement(Renderer, {
      layout,
      recipe: options.recipe,
      palette,
      fontStack,
      exifData: options.exifData,
      imageHref: options.imageHref ?? '',
      excludePhoto: options.excludePhoto ?? true,
      hideFrameForCompare: false,
    }),
  );

  return {
    dataUrl: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgMarkup)}`,
    layout,
  };
}

interface SpreadOverlayMarkupOptions {
  items: WorkspaceItem[];
  sourceDimensions: Array<{ width: number; height: number }>;
  layoutId: SpreadLayoutId;
  recipe: FramingRecipe;
  excludePhoto?: boolean;
}

/**
 * Renders a curated zero-crop diptych/triptych outer-frame SVG for full-res Canvas export.
 */
export function buildSpreadSvgDataUrl(options: SpreadOverlayMarkupOptions): {
  dataUrl: string;
  layout: SpreadLayoutGeometry;
} {
  const layout = computeSpreadLayout(
    options.sourceDimensions,
    options.layoutId,
    options.recipe.marginScale,
  );

  const svgMarkup = renderToStaticMarkup(
    createElement(SpreadComposition, {
      items: options.items,
      layout,
      layoutId: options.layoutId,
      recipe: options.recipe,
      excludePhoto: options.excludePhoto ?? true,
    }),
  );

  return {
    dataUrl: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgMarkup)}`,
    layout,
  };
}
