import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { FRAME_FONTS, PAPER_TONES } from '../data/mockData';
import { FRAME_RENDERERS } from '../components/watermark/FrameComposition';
import type { ExifData, FramingRecipe } from '../types/app';
import { computeFrameLayout, type FrameLayoutGeometry } from './framingLayout';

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
