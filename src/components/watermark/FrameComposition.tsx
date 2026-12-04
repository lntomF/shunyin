import type { ReactElement } from 'react';
import { FRAME_FONTS, PAPER_TONES } from '../../data/mockData';
import type { ExifData, FramingRecipe, StyleId } from '../../types/app';
import { computeFrameLayout } from '../../utils/framingLayout';
import { EditorialFolioTemplate } from './EditorialFolioTemplate';
import { FilmBorderTemplate } from './FilmBorderTemplate';
import { MinimalBlackFrameTemplate } from './MinimalBlackFrameTemplate';
import { MinimalWhiteFooterTemplate } from './MinimalWhiteFooterTemplate';
import { PolaroidStyleTemplate } from './PolaroidStyleTemplate';
import { PortraitGalleryCardTemplate } from './PortraitGalleryCardTemplate';
import type { FrameRenderProps } from './types';
import { WhiteFooterBrandTemplate } from './WhiteFooterBrandTemplate';

export const FRAME_RENDERERS: Record<StyleId, (props: FrameRenderProps) => ReactElement> = {
  'minimal-white-footer': MinimalWhiteFooterTemplate,
  'editorial-folio': EditorialFolioTemplate,
  'film-border': FilmBorderTemplate,
  'portrait-gallery-card': PortraitGalleryCardTemplate,
  'white-footer-brand': WhiteFooterBrandTemplate,
  'minimal-black-frame': MinimalBlackFrameTemplate,
  'polaroid-style': PolaroidStyleTemplate,
};

interface FrameCompositionProps {
  sourceWidth: number;
  sourceHeight: number;
  imageHref: string;
  exifData: ExifData;
  recipe: FramingRecipe;
  excludePhoto?: boolean;
  hideFrameForCompare?: boolean;
  className?: string;
}

/**
 * Live 60fps SVG composition rendered directly in the DOM for zero-debounce,
 * zero-blur interactive framing preview.
 */
export function FrameComposition({
  sourceWidth,
  sourceHeight,
  imageHref,
  exifData,
  recipe,
  excludePhoto = false,
  hideFrameForCompare = false,
  className = '',
}: FrameCompositionProps) {
  const layout = computeFrameLayout(sourceWidth, sourceHeight, recipe);
  const palette = PAPER_TONES[recipe.paperTone];
  const fontStack = FRAME_FONTS[recipe.fontFamily];
  const Renderer = FRAME_RENDERERS[recipe.styleId];

  return (
    <div
      className={className}
      style={{
        aspectRatio: `${layout.canvasWidth} / ${layout.canvasHeight}`,
      }}
    >
      <Renderer
        layout={layout}
        recipe={recipe}
        palette={palette}
        fontStack={fontStack}
        exifData={exifData}
        imageHref={imageHref}
        excludePhoto={excludePhoto}
        hideFrameForCompare={hideFrameForCompare}
      />
    </div>
  );
}
